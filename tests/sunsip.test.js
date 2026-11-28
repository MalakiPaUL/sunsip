import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import fs from 'fs';
import path from 'path';

let dom;
let window;
let document;

const HTML_PATH = path.resolve('sunsip_web.html');

beforeEach(async () => {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'dangerously' });
  window = dom.window;
  document = window.document;
  window.sessionStorage.clear();
});

afterEach(() => {
  dom?.destroy?.();
  dom?.close?.();
});

describe('sunsip storefront', () => {
  it('loads the page without errors', () => {
    expect(document.title).toBe('Home — SunSip');
    expect(document.getElementById('page-home')).not.toBeNull();
    expect(document.getElementById('products-grid')).not.toBeNull();
  });

  it('PRODUCTS catalog contains 10 items sourced from products folder', () => {
    const products = window.PRODUCTS;
    expect(Array.isArray(products)).toBe(true);
    expect(products.length).toBe(10);
    const ids = products.map((p) => p.id).sort();
    expect(ids).toEqual([
      'blueberry',
      'caramelmacchiato',
      'dirtymatcha',
      'mocha',
      'oreolatte',
      'saltedcaramel',
      'spanishlatte',
      'ubelatte',
      'vanillalatte',
      'whitemoccha'
    ]);
    for (const p of products) {
      expect(p.image).toMatch(/^products\/.*\.png$/);
      expect(typeof p.price).toBe('number');
      expect(typeof p.name).toBe('string');
      expect(typeof p.category).toBe('string');
    }
  });

  it('formatPeso formats with ₱ and two decimals', () => {
    expect(window.formatPeso(365)).toBe('₱365.00');
    expect(window.formatPeso(1650)).toBe('₱1,650.00');
    expect(window.formatPeso(0)).toBe('₱0.00');
  });

  it('filterProducts filters by category and renders grid', () => {
    window.filterProducts('Iced Lattes');
    const grid = document.getElementById('products-grid');
    const cards = grid.querySelectorAll('article');
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      expect(card.textContent).toContain('Iced Lattes');
    }

    window.filterProducts('All');
    const allCards = document.getElementById('products-grid').querySelectorAll('article');
    expect(allCards.length).toBe(10);
  });

  it('addToCart adds items and updates cart UI', () => {
    window.addToCart('mocha');
    const badge = document.getElementById('cart-badge');
    expect(badge.textContent).toBe('1');

    window.addToCart('mocha');
    expect(badge.textContent).toBe('2');

    window.addToCart('vanillalatte');
    expect(badge.textContent).toBe('3');
  });

  it('updateCartQty decrements and removes at zero', () => {
    window.addToCart('mocha');
    window.updateCartQty('mocha', -1);
    expect(document.getElementById('cart-badge').textContent).toBe('0');

    window.addToCart('mocha');
    window.updateCartQty('mocha', -5);
    expect(document.getElementById('cart-badge').textContent).toBe('0');
  });

  it('handleCheckout clears cart and shows demo toast', () => {
    const toastSpy = vi.spyOn(window, 'showToast');
    window.addToCart('mocha');
    expect(document.getElementById('cart-badge').textContent).toBe('1');
    toastSpy.mockClear();

    window.handleCheckout();
    expect(document.getElementById('cart-badge').textContent).toBe('0');
    expect(toastSpy).toHaveBeenCalled();
    const msg = toastSpy.mock.calls[0][0];
    expect(msg).toContain('DEMO ORDER');
    expect(msg).toContain('no real payment');
    toastSpy.mockRestore();
  });

  it('auth persists to sessionStorage and clears on logout', () => {
    window.saveDemoUser({ name: 'Test User', email: 'test@example.com' });
    expect(window.sessionStorage.getItem('frostbean_demo_user')).toBe(
      JSON.stringify({ name: 'Test User', email: 'test@example.com' })
    );

    const loaded = window.loadDemoUser();
    expect(loaded.name).toBe('Test User');
    expect(loaded.email).toBe('test@example.com');

    window.handleLogout();
    expect(window.sessionStorage.getItem('frostbean_demo_user')).toBeNull();
  });

  it('renders signed-out auth UI by default', () => {
    window.renderAuthUI();
    const desktop = document.getElementById('desktop-auth-area');
    expect(desktop.textContent).toContain('Login');
    expect(desktop.textContent).toContain('Sign Up');
  });
});
