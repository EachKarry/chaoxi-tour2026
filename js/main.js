/* ==========================================================
   潮汐漫溢 · 全站交互脚本  js/main.js
   包含：移动端菜单、回到顶部、滚动显现、列表筛选、
         图集灯箱、观演问答折叠、留言墙表单校验与本地存储
   写法：原生 JavaScript（ES5 语法），不依赖任何外部库
   ========================================================== */
(function () {
    'use strict';

    /* ---------- 小工具 ---------- */
    function $(selector, scope) {
        return (scope || document).querySelector(selector);
    }

    function $all(selector, scope) {
        return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
    }

    function on(el, type, handler) {
        if (el) {
            el.addEventListener(type, handler, false);
        }
    }

    /* ---------- 1. 页眉滚动阴影 ---------- */
    var header = $('#siteHeader');
    function updateHeader() {
        if (!header) {
            return;
        }
        if (window.pageYOffset > 8) {
            header.style.boxShadow = '0 10px 30px rgba(0, 6, 14, .45)';
        } else {
            header.style.boxShadow = 'none';
        }
    }

    /* ---------- 2. 移动端导航 ---------- */
    var navToggle = $('#navToggle');
    var mainNav = $('#mainNav');
    on(navToggle, 'click', function () {
        if (!mainNav) {
            return;
        }
        var isOpen = mainNav.classList.toggle('is-open');
        navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        navToggle.textContent = isOpen ? '收起' : '菜单';
    });

    /* ---------- 3. 回到顶部 ---------- */
    var toTop = $('#toTop');
    function updateToTop() {
        if (!toTop) {
            return;
        }
        if (window.pageYOffset > 420) {
            toTop.classList.add('is-show');
        } else {
            toTop.classList.remove('is-show');
        }
    }
    on(toTop, 'click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    function onScroll() {
        updateHeader();
        updateToTop();
    }
    on(window, 'scroll', onScroll);
    onScroll();

    /* ---------- 4. 滚动显现（有 data-reveal 属性的元素） ---------- */
    (function initReveal() {
        var items = $all('[data-reveal]');
        if (!items.length) {
            return;
        }
        if (!('IntersectionObserver' in window)) {
            return;
        }
        items.forEach(function (el) {
            el.classList.add('reveal');
        });
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-in');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
        items.forEach(function (el) {
            observer.observe(el);
        });
    })();

    /* ---------- 5. 通用筛选（巡演列表、图集） ---------- */
    function initFilter(config) {
        var bar = $(config.bar);
        if (!bar) {
            return;
        }
        var buttons = $all('.filter-btn', bar);
        var items = $all(config.itemSelector, document);
        var countEl = $(config.countSelector);
        var total = items.length;

        function apply(value) {
            var shown = 0;
            items.forEach(function (item) {
                var tags = (item.getAttribute('data-tags') || item.getAttribute('data-cat') || '').split(/\s+/);
                var match = value === 'all' || tags.indexOf(value) !== -1;
                item.classList.toggle('is-hidden', !match);
                if (match) {
                    shown += 1;
                }
            });
            if (countEl) {
                countEl.textContent = config.countTemplate
                    .replace('{shown}', shown)
                    .replace('{total}', total);
            }
            // 图集筛掉图片后同步灯箱序列
            if (config.afterFilter) {
                config.afterFilter();
            }
        }

        buttons.forEach(function (btn) {
            on(btn, 'click', function () {
                buttons.forEach(function (b) {
                    b.classList.remove('is-active');
                    b.setAttribute('aria-pressed', 'false');
                });
                btn.classList.add('is-active');
                btn.setAttribute('aria-pressed', 'true');
                apply(btn.getAttribute('data-filter'));
            });
        });
    }

    /* ---------- 6. 图集灯箱 ---------- */
    var lightbox = (function initLightbox() {
        var box = $('#lightbox');
        if (!box) {
            return { refresh: function () {} };
        }
        var img = $('#lbImg');
        var cap = $('#lbCap');
        var btnPrev = $('#lbPrev');
        var btnNext = $('#lbNext');
        var btnClose = $('#lbClose');
        var list = [];
        var index = 0;
        var lastFocus = null;

        function visibleItems() {
            return $all('.gallery-item').filter(function (item) {
                return !item.classList.contains('is-hidden');
            });
        }

        function render() {
            var item = list[index];
            if (!item) {
                return;
            }
            img.src = item.getAttribute('data-src');
            img.alt = item.getAttribute('data-title') || '图集图片';
            var title = item.getAttribute('data-title') || '';
            var desc = item.getAttribute('data-desc') || '';
            cap.textContent = '';
            cap.appendChild(document.createTextNode(title + ' · ' + (index + 1) + ' / ' + list.length));
            var small = document.createElement('span');
            small.textContent = desc;
            cap.appendChild(small);
        }

        function open(item) {
            list = visibleItems();
            index = list.indexOf(item);
            if (index < 0) {
                index = 0;
            }
            lastFocus = document.activeElement;
            box.hidden = false;
            box.classList.add('is-open');
            document.body.style.overflow = 'hidden';
            render();
            btnClose.focus();
        }

        function close() {
            box.classList.remove('is-open');
            box.hidden = true;
            document.body.style.overflow = '';
            if (lastFocus && lastFocus.focus) {
                lastFocus.focus();
            }
        }

        function step(delta) {
            if (!list.length) {
                return;
            }
            index = (index + delta + list.length) % list.length;
            render();
        }

        on($('#galleryGrid'), 'click', function (event) {
            var link = event.target.closest ? event.target.closest('.gallery-item') : null;
            if (!link) {
                return;
            }
            event.preventDefault();
            open(link);
        });

        on(btnPrev, 'click', function () { step(-1); });
        on(btnNext, 'click', function () { step(1); });
        on(btnClose, 'click', close);
        on(box, 'click', function (event) {
            if (event.target === box) {
                close();
            }
        });
        on(document, 'keydown', function (event) {
            if (box.hidden) {
                return;
            }
            if (event.key === 'Escape') {
                close();
            } else if (event.key === 'ArrowLeft') {
                step(-1);
            } else if (event.key === 'ArrowRight') {
                step(1);
            }
        });

        return { refresh: function () { list = visibleItems(); } };
    })();

    /* ---------- 7. 列表筛选实例 ---------- */
    initFilter({
        bar: '#tourFilter',
        itemSelector: '.station-row',
        countSelector: '#tourCount',
        countTemplate: '当前显示 {shown} / {total} 站'
    });

    initFilter({
        bar: '#galleryFilter',
        itemSelector: '.gallery-item',
        countSelector: '#galleryCount',
        countTemplate: '当前显示 {shown} / {total} 张',
        afterFilter: function () {
            lightbox.refresh();
        }
    });

    /* ---------- 8. 详情页锚点导航高亮 ---------- */
    (function initSpy() {
        var nav = $('#cityNav');
        if (!nav || !('IntersectionObserver' in window)) {
            return;
        }
        var links = $all('a', nav);
        var sections = $all('.city-section');
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) {
                    return;
                }
                var id = entry.target.getAttribute('id');
                links.forEach(function (link) {
                    link.classList.toggle('is-current', link.getAttribute('href') === '#' + id);
                });
            });
        }, { rootMargin: '-30% 0px -58% 0px', threshold: 0 });
        sections.forEach(function (section) {
            observer.observe(section);
        });
    })();

    /* ---------- 9. 观演问答折叠 ---------- */
    $all('.acc-trigger').forEach(function (trigger) {
        on(trigger, 'click', function () {
            var item = trigger.parentNode;
            var isOpen = item.classList.contains('is-open');
            $all('.acc-item').forEach(function (other) {
                other.classList.remove('is-open');
                var t = $('.acc-trigger', other);
                if (t) {
                    t.setAttribute('aria-expanded', 'false');
                }
            });
            if (!isOpen) {
                item.classList.add('is-open');
                trigger.setAttribute('aria-expanded', 'true');
            }
        });
    });

    /* ---------- 10. 应援留言墙 ---------- */
    (function initWall() {
        var form = $('#messageForm');
        if (!form) {
            return;
        }
        var STORAGE_KEY = 'tide_wall_v1';
        var nameInput = $('#nickname');
        var cityInput = $('#city');
        var textInput = $('#content');
        var charCount = $('#charCount');
        var charMeta = $('#charMeta');
        var formMsg = $('#formMsg');
        var wall = $('#wallList');
        var wallCount = $('#wallCount');
        var maxLength = 120;
        var minLength = 10;
        var keepResetMessage = false;

        var stored = [];
        try {
            stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
            if (!Array.isArray(stored)) {
                stored = [];
            }
        } catch (error) {
            stored = [];
        }

        function refreshCount() {
            var len = textInput.value.length;
            if (charCount) {
                charCount.textContent = String(len);
            }
            if (charMeta) {
                charMeta.classList.toggle('is-warn', len > 0 && len < minLength);
            }
        }

        function updateWallCount() {
            if (wallCount) {
                wallCount.textContent = String($all('.wall-item', wall).length);
            }
        }

        function formatTime(iso) {
            var d = new Date(iso);
            if (isNaN(d.getTime())) {
                return '';
            }
            function pad(n) {
                return n < 10 ? '0' + n : String(n);
            }
            return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) +
                ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
        }

        function createMessage(data, prepend) {
            var item = document.createElement('div');
            item.className = 'wall-item';

            var top = document.createElement('div');
            top.className = 'wall-item-top';

            var name = document.createElement('strong');
            name.textContent = data.name;

            var meta = document.createElement('span');
            meta.textContent = data.city + ' · ' + formatTime(data.time);

            top.appendChild(name);
            top.appendChild(meta);

            var text = document.createElement('p');
            text.textContent = data.text;

            item.appendChild(top);
            item.appendChild(text);

            if (prepend && wall.firstChild) {
                wall.insertBefore(item, wall.firstChild);
            } else {
                wall.appendChild(item);
            }
        }

        // 渲染本地保存的留言：倒序插入到最前面，保证新留言在上、内置示例在下
        for (var s = stored.length - 1; s >= 0; s--) {
            var saved = stored[s];
            if (saved && saved.name && saved.city && saved.text) {
                createMessage(saved, true);
            }
        }
        updateWallCount();

        on(textInput, 'input', refreshCount);
        refreshCount();

        function setError(message, field) {
            formMsg.textContent = message;
            formMsg.classList.remove('is-ok');
            if (field && field.focus) {
                field.focus();
            }
        }

        on(form, 'submit', function (event) {
            event.preventDefault();
            var name = nameInput.value.replace(/^\s+|\s+$/g, '');
            var city = cityInput.value;
            var text = textInput.value.replace(/^\s+|\s+$/g, '');

            if (name.length < 2 || name.length > 12) {
                setError('请填写 2–12 个字的昵称（可用“小螃蟹”之类的名字）。', nameInput);
                return;
            }
            if (!city) {
                setError('请选择你所在的城市。', cityInput);
                return;
            }
            if (text.length < minLength) {
                setError('留言至少写 ' + minLength + ' 个字，再多说一点点吧。', textInput);
                return;
            }
            if (text.length > maxLength) {
                setError('留言请控制在 ' + maxLength + ' 个字以内。', textInput);
                return;
            }

            var data = {
                name: name,
                city: city,
                text: text,
                time: new Date().toISOString()
            };

            stored.unshift(data);
            if (stored.length > 30) {
                stored = stored.slice(0, 30);
            }
            try {
                window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
            } catch (error) {
                // 浏览器禁用本地存储时，留言仍会显示在当前页面
            }

            createMessage(data, true);
            updateWallCount();
            keepResetMessage = true;
            form.reset();
            refreshCount();
            formMsg.textContent = '留言已贴上墙，谢谢你的这一句。';
            formMsg.classList.add('is-ok');
        });

        on(form, 'reset', function () {
            window.setTimeout(function () {
                refreshCount();
                if (keepResetMessage) {
                    keepResetMessage = false;
                    return;
                }
                formMsg.textContent = '';
                formMsg.classList.remove('is-ok');
            }, 0);
        });
    })();
})();
