import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = file => readFileSync(file, 'utf8');
const { routes } = JSON.parse(read('vercel.json'));

function routeFor(path) {
    for (const route of routes) {
        if (route.handle === 'filesystem') return null;
        const pattern = new RegExp('^' + route.src);
        if (pattern.test(path)) return route.dest ? path.replace(pattern, route.dest) : route;
    }
}

test('the homepage and the direct Index link reach separate archive pages', () => {
    for (const path of ['/', '/index.html']) {
        assert.equal(routeFor(path), 'https://hanifarchives.vercel.app/');
    }
    for (const path of ['/index', '/index/']) {
        assert.equal(routeFor(path), 'https://hanifarchives.vercel.app/archive-index');
    }
});

test('project routes and their supporting files reach the archive', () => {
    for (const slug of ['driving', 'sealer', 'amr', 'city', 'camshaft']) {
        for (const suffix of ['', '/']) {
            const path = '/projects/' + slug + suffix;
            assert.equal(routeFor(path), 'https://hanifarchives.vercel.app' + path);
        }
    }
    for (const path of ['/projects/driving/rig.webp', '/projects/amr/factory.glb', '/favicon.ico']) {
        assert.equal(routeFor(path), 'https://hanifarchives.vercel.app' + path);
    }
});

test('the Work stories and the inspection viewer use the same archive deployment', () => {
    for (const path of [
        '/stories', '/asperio.html', '/infinitigroup.html',
        '/stories/asperio/file/', '/stories/infinitigroup/essay/',
        '/stories/inspection.glb', '/stories/inspection-dent-1.webp', '/stories/camshaft.webp'
    ]) {
        assert.equal(routeFor(path), 'https://hanifarchives.vercel.app' + path);
    }
    assert.equal(routeFor('/stories/'), 'https://hanifarchives.vercel.app/stories/');
    assert.equal(routeFor('/battery-research.html'), null);
    assert.equal(routeFor('/posts/the-new-worlds-bottleneck.html'), null);
});

test('the old simulator error link recovers and nested 404s link to the site root', () => {
    const redirect = routeFor('/projects/driving/index.html');
    assert.equal(redirect.status, 308);
    assert.equal(redirect.headers.Location, '/projects/driving/');
    const errorPage = read('404.html');
    assert.equal(errorPage.match(/<a href="\/"/g)?.length, 2);
    assert.match(errorPage, /href="\/style.css"/);
    assert.match(errorPage, /src="\/js\/main.js"/);
});

test('published detail pages link back to an archive section', () => {
    for (const name of readdirSync('_projects').filter(name => name.endsWith('.md'))) {
        const html = read(name.replace(/\.md$/, '.html'));
        assert.match(html, /href="\/#(work|projects)" class="nav-back"/, name);
    }
    for (const post of readdirSync('posts').filter(name => name.endsWith('.html'))) {
        const html = read('posts/' + post);
        assert.ok(html.includes('href="/#writing"'), post);
        assert.ok(html.includes('rel="canonical" href="https://hanif.info/posts/' + post + '"'), post);
    }
});
