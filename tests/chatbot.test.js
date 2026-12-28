'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const CHATBOT_PATH = path.join(__dirname, '../static/js/chatbot.js');

function loadChatbot() {
  const inserted = [];
  const storage = new Map();
  const messagesContainer = {
    innerHTML: '',
    scrollTop: 0,
    scrollHeight: 100,
    insertAdjacentHTML(position, html) {
      inserted.push({ position, html });
      this.innerHTML += html;
    },
  };
  const sandbox = {
    URL,
    Date,
    Math,
    JSON,
    console,
    setTimeout,
    sessionStorage: {
      getItem: (key) => (storage.has(key) ? storage.get(key) : null),
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    document: {
      addEventListener: () => {},
      getElementById: (id) => (id === 'krkn-chat-messages' ? messagesContainer : null),
      createElement: () => {
        let value = '';
        return {
          set textContent(next) {
            value = String(next);
          },
          get textContent() {
            return value;
          },
        };
      },
    },
    window: {
      location: { hostname: 'localhost', pathname: '/' },
    },
  };

  const source = fs.readFileSync(CHATBOT_PATH, 'utf8');
  vm.runInNewContext(`${source}\nthis.KrknChatbot = KrknChatbot;`, sandbox);

  const instance = Object.create(sandbox.KrknChatbot.prototype);
  instance.messages = [];
  instance.sessionKey = 'krkn-chat-session';
  instance.maxPersistedMessages = 20;

  return { instance, inserted, messagesContainer, storage };
}

test('formatMessage escapes raw HTML and XSS payloads', () => {
  const { instance } = loadChatbot();
  const output = instance.formatMessage('<img src=x onerror=alert(document.domain)>');

  assert.doesNotMatch(output, /<img\b/i);
  assert.match(output, /&lt;img src=x onerror=alert\(document\.domain\)&gt;/);

  const scriptOutput = instance.formatMessage('<script>alert(1)</script>');
  assert.doesNotMatch(scriptOutput, /<script\b/i);
  assert.match(scriptOutput, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('formatMessage blocks unsafe link schemes and attribute breakouts', () => {
  const { instance } = loadChatbot();
  const unsafe = [
    '[x](javascript:alert(1))',
    '[x](JAVASCRIPT:alert(1))',
    '[x](  javascript:alert(1))',
    '[x](data:text/html,<script>alert(1)</script>)',
    '[x](vbscript:msgbox(1))',
    '[x](file:///etc/passwd)',
    '[x](//evil.example/phish)',
    '[x](java&#115;cript:alert(1))',
    '[x](https://example.com/" onmouseover="alert(1))',
    "[x](https://example.com/' onclick='alert(1))",
  ];

  for (const input of unsafe) {
    const output = instance.formatMessage(input);
    assert.doesNotMatch(output, /<a\b/i, `expected unsafe link to be rejected: ${input}`);
    assert.doesNotMatch(output, /<script\b/i, `expected script tag to be escaped: ${input}`);
    assert.doesNotMatch(output, /on(?:mouseover|click)=["']/i, `expected no unescaped handler: ${input}`);
  }
});

test('formatMessage preserves safe markdown, multiline paragraphs, and valid links', () => {
  const { instance } = loadChatbot();
  const output = instance.formatMessage(
    '**Bold** *italic* `kubectl delete pod <pod-name>`\n[docs](https://krkn-chaos.dev/docs/?a=1&b=2) [http](http://example.com) [rel](/docs/scenarios/) [dot](./next) [up](../prev) [frag](#top) [**bold link**](https://krkn-chaos.dev)'
  );

  assert.match(output, /<p><strong>Bold<\/strong> <em>italic<\/em> <code>kubectl delete pod &lt;pod-name&gt;<\/code><\/p>/);
  assert.match(output, /<a href="https:\/\/krkn-chaos\.dev\/docs\/\?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">docs<\/a>/);
  assert.match(output, /<a href="http:\/\/example\.com\/" target="_blank" rel="noopener noreferrer">http<\/a>/);
  assert.match(output, /<a href="\/docs\/scenarios\/" target="_blank" rel="noopener noreferrer">rel<\/a>/);
  assert.match(output, /<a href="\.\/next" target="_blank" rel="noopener noreferrer">dot<\/a>/);
  assert.match(output, /<a href="\.\.\/prev" target="_blank" rel="noopener noreferrer">up<\/a>/);
  assert.match(output, /<a href="#top" target="_blank" rel="noopener noreferrer">frag<\/a>/);
  assert.match(output, /<a href="https:\/\/krkn-chaos\.dev\/" target="_blank" rel="noopener noreferrer"><strong>bold link<\/strong><\/a>/);
});

test('addMessage sanitizes message HTML and clamps sender class', () => {
  const { instance, inserted, storage } = loadChatbot();
  instance.addMessage('<img src=x onerror=alert(1)>', 'user" onclick="alert(1)');

  assert.equal(inserted.length, 1);
  assert.doesNotMatch(inserted[0].html, /<img\b/i);
  assert.doesNotMatch(inserted[0].html, /onclick="/i);
  assert.match(inserted[0].html, /krkn-message-bot/);

  const saved = JSON.parse(storage.get('krkn-chat-session'));
  assert.equal(saved.length, 1);
  assert.equal(saved[0].sender, 'bot');
  assert.equal(saved[0].text, '<img src=x onerror=alert(1)>');
});

test('session restore renders tampered sessionStorage payloads as escaped text', () => {
  const { instance, inserted, storage } = loadChatbot();
  storage.set(
    'krkn-chat-session',
    JSON.stringify([
      { text: '<svg onload=alert(1)>', sender: 'bot', timestamp: '2026-01-01T00:00:00Z' },
      { text: 'kubectl delete pod <pod-name>', sender: 'user', timestamp: '2026-01-01T00:00:01Z' },
    ])
  );

  const restored = instance.loadSession();
  assert.equal(restored.length, 2);
  restored.forEach((msg) => instance.addMessage(msg.text, msg.sender, true));

  assert.doesNotMatch(inserted[0].html, /<svg\b/i);
  assert.match(inserted[0].html, /&lt;svg onload=alert\(1\)&gt;/);
  assert.match(inserted[1].html, /kubectl delete pod &lt;pod-name&gt;/);
});

test('sanitizeText and formatMessage handle non-string and null-byte inputs safely', () => {
  const { instance } = loadChatbot();

  assert.equal(instance.sanitizeText(null), '');
  assert.equal(instance.sanitizeText(undefined), '');
  assert.equal(instance.sanitizeText('abc\0def'), 'abcdef');
  assert.equal(instance.sanitizeText('kubectl delete pod <pod-name>'), 'kubectl delete pod <pod-name>');
  assert.equal(instance.formatMessage(null), '<p>No response available</p>');
  assert.equal(instance.formatMessage(''), '<p>No response available</p>');
  assert.equal(instance.formatMessage('   \n  '), '<p>No response available</p>');
});
