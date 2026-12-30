Object.assign(window.app, {
    newsboard: {
            data: [],
            activeIndex: 0,
            _compareId: (a, b) => {
                const sa = String(a || '').trim();
                const sb = String(b || '').trim();
                if (/^\d+$/.test(sa) && /^\d+$/.test(sb)) {
                    try {
                        const ba = BigInt(sa);
                        const bb = BigInt(sb);
                        return ba > bb ? 1 : (ba < bb ? -1 : 0);
                    } catch (e) { }
                }
                return sa.localeCompare(sb);
            },
            fetchLatest: async (silent = true) => {
                try {
                    const res = await fetch('/api/discord');
                    if (!res.ok) throw new Error("Không thể tải bảng tin");
                    const data = await res.json();
                    if (Array.isArray(data) && data.length > 0) {
                        app.newsboard.data = data.sort((a, b) => app.newsboard._compareId(b.id, a.id));
                        const modal = document.getElementById('newsboard-modal');
                        const isOpen = modal && !modal.classList.contains('hidden');
                        if (isOpen) {
                            app.newsboard.renderSidebar();
                            app.newsboard.markAsRead();
                        } else {
                            app.newsboard.renderSidebar();
                            app.newsboard.renderContent(Math.min(app.newsboard.activeIndex, app.newsboard.data.length - 1));
                            app.newsboard.updateBadge();
                        }
                    }
                } catch (e) {
                    if (!silent) console.log("Newsboard Error:", e);
                }
            },
            init: async () => {
                await app.newsboard.fetchLatest(false);
            },
            getUnreadCount: () => {
                if (!app.newsboard.data || app.newsboard.data.length === 0) return 0;
                let lastReadId = null;
                try {
                    lastReadId = localStorage.getItem('vnbus_news_last_read_id');
                } catch (err) {
                    return 0;
                }
                if (!lastReadId) return app.newsboard.data.length;
                let unread = 0;
                for (let i = 0; i < app.newsboard.data.length; i++) {
                    if (app.newsboard._compareId(app.newsboard.data[i].id, lastReadId) > 0) {
                        unread++;
                    } else {
                        break;
                    }
                }
                return unread;
            },
            updateBadge: () => {
                const badge = document.getElementById('vnb-news-badge');
                if (!badge) return;
                const count = app.newsboard.getUnreadCount();
                if (count > 0) {
                    badge.textContent = count > 9 ? '9+ mới' : `${count} mới`;
                    badge.classList.remove('hidden');
                } else {
                    badge.textContent = '';
                    badge.classList.add('hidden');
                }
            },
            markAsRead: () => {
                if (app.newsboard.data && app.newsboard.data.length > 0) {
                    try {
                        localStorage.setItem('vnbus_news_last_read_id', String(app.newsboard.data[0].id));
                        localStorage.setItem('vnbus_news_last_read_at', new Date().toISOString());
                    } catch (err) { }
                }
                app.newsboard.updateBadge();
            },
            renderSidebar: () => {
                const toc = document.getElementById('newsboard-toc');
                if (!toc) return;
                toc.innerHTML = app.newsboard.data.map((item, index) => {
                    const isActive = index === app.newsboard.activeIndex;
                    const bgClass = isActive ? 'bg-black border-black shadow-sm' : 'bg-card hover:bg-accent border-border';
                    return `
                    <div class="p-3 rounded-lg cursor-pointer mb-2 border transition-colors ${bgClass}" onclick="app.newsboard.renderContent(${index})">
                        <div class="text-[10px] ${isActive ? 'text-gray-300' : 'text-muted-foreground'} font-bold mb-1">${app.utils.escapeHtml(item.date || 'Hôm nay')}</div>
                        <div class="text-sm font-bold ${isActive ? 'text-white' : 'text-foreground'} line-clamp-2 leading-snug">${app.utils.escapeHtml(item.title || 'Thông báo hệ thống')}</div>
                        <div class="text-xs ${isActive ? 'text-muted-foreground' : 'text-muted-foreground'} mt-1 line-clamp-1">${app.utils.escapeHtml(app.utils.stripMarkdown(item.summary) || 'Nhấn để xem chi tiết...')}</div>
                    </div>
                    `;
                }).join('');
            },
            renderContent: (index) => {
                app.newsboard.activeIndex = index;
                const item = app.newsboard.data[index];
                if (!item) return;
                document.getElementById('news-date').innerText = item.date || 'Hôm nay';
                document.getElementById('news-title').innerText = item.title || 'Thông báo';
                const avatarEl = document.getElementById('news-author-avatar');
                const nameEl = document.getElementById('news-author-name');
                if (item.authorName) {
                    nameEl.innerText = item.authorName;
                    nameEl.classList.remove('hidden');
                    if (item.authorAvatar) {
                        avatarEl.src = item.authorAvatar;
                        avatarEl.classList.remove('hidden');
                    } else {
                        avatarEl.classList.add('hidden');
                    }
                } else {
                    nameEl.classList.add('hidden');
                    avatarEl.classList.add('hidden');
                }
                const contentHtml = marked.parse(item.content || '');
                const newsBody = document.getElementById('news-body');
                newsBody.innerHTML = DOMPurify.sanitize(contentHtml);
                const firstH1 = newsBody.querySelector('h1');
                if (firstH1) firstH1.remove();
                app.newsboard.renderSidebar();
                const contentArea = document.querySelector('#newsboard-modal .overflow-y-auto');
                if (contentArea) contentArea.scrollTop = 0;
            },
            checkAndShow: () => {
                app.newsboard.updateBadge();
            },
            open: () => {
                const modal = document.getElementById('newsboard-modal');
                const content = document.getElementById('newsboard-content');
                modal.classList.remove('hidden');
                app.ui.lockScroll();
                if (!app.newsboard.data || app.newsboard.data.length === 0) {
                    app.newsboard.fetchLatest(false);
                } else {
                    app.newsboard.markAsRead();
                }
                setTimeout(() => {
                    content.classList.remove('opacity-0', 'scale-95');
                    content.classList.add('opacity-100', 'scale-100');
                }, 10);
            },
            close: () => {
                const modal = document.getElementById('newsboard-modal');
                const content = document.getElementById('newsboard-content');
                content.classList.remove('opacity-100', 'scale-100');
                content.classList.add('opacity-0', 'scale-95');
                setTimeout(() => {
                    modal.classList.add('hidden');
                    app.ui.unlockScroll();
                }, 200);
            }
        },

    help: {
                data: [],
                policies: [
                    { slug: 'intro', title: 'Giới thiệu dự án', desc: 'Tổng quan về mục tiêu, phạm vi và cách VNBUSARCHIVE hoạt động.', icon: 'fa-circle-info', url: 'https://raw.githubusercontent.com/hoyuuna/VNBUSARCHIVE/refs/heads/main/README.md' },
                    { slug: 'ar', title: 'Quy định kiểm duyệt', desc: 'Điều kiện và tiêu chuẩn để ảnh được duyệt đăng tải lên hệ thống.', icon: 'fa-list-check', url: 'https://raw.githubusercontent.com/hoyuuna/VNBUSARCHIVE/refs/heads/main/doc/Requirements.md' },
                    { slug: 'tos', title: 'Chính sách & Điều khoản', desc: 'Chính sách bảo mật, bản quyền và các điều khoản khi sử dụng website.', icon: 'fa-shield-halved', url: 'https://raw.githubusercontent.com/hoyuuna/VNBUSARCHIVE/refs/heads/main/doc/Policy.md' },
                    { slug: 'cr', title: 'Tiêu chuẩn bình luận', desc: 'Quy tắc ứng xử và tiêu chuẩn khi bình luận trên hệ thống.', icon: 'fa-comments', url: 'https://raw.githubusercontent.com/hoyuuna/VNBUSARCHIVE/refs/heads/main/doc/Chat-rule.md' },
                    { slug: 'api-docs', title: 'Tài liệu API', desc: 'Hướng dẫn sử dụng và tích hợp Public API v1.', icon: 'fa-code', url: 'https://raw.githubusercontent.com/hoyuuna/VNBUSARCHIVE/refs/heads/main/doc/api.md' }
                ],
                renderPolicyGrid: () => {
                    const grid = document.getElementById('policy-grid');
                    if (!grid) return;
                    grid.innerHTML = app.help.policies.map(p => `
                        <div onclick="app.utils.navigate('/${p.slug}')" class="bg-card border border-border rounded-xl p-5 hover:shadow-md hover:border-ring transition-colors cursor-pointer flex flex-col h-full group">
                            <div class="help-icon-circle w-10 h-10 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-base mb-4 shrink-0 group-hover:bg-black group-hover:text-white transition-colors">
                                <i class="fa-solid ${p.icon}"></i>
                            </div>
                            <h3 class="font-bold text-base text-foreground mb-2 line-clamp-2 transition-colors">${p.title}</h3>
                            <p class="text-xs text-foreground line-clamp-3 mb-2 flex-1 leading-relaxed">${p.desc}</p>
                            <span class="text-[10px] text-muted-foreground font-bold mt-auto pt-2">Xem chi tiết <i class="fa-solid fa-arrow-right ml-1"></i></span>
                        </div>
                    `).join('');
                },
                loadList: async () => {
                    app.views.switch('help-list', false);
                    document.title = 'Trung tâm hỗ trợ | VNBUSARCHIVE';
                    app.help.renderPolicyGrid();
                    const container = document.getElementById('help-grid');
                    if (app.help.data.length === 0) {
                        container.innerHTML = '<div class="col-span-full text-center py-20 text-muted-foreground"><span class="tracker-dots mb-2 text-foreground" aria-hidden="true"><span></span><span></span><span></span></span><p>Đang tải dữ liệu...</p></div>';
                        try {
                            const res = await fetch('/api/discord?type=help');
                            if (!res.ok) throw new Error("Lỗi fetch API");
                            const data = await res.json();
                            app.help.data = Array.isArray(data) ? data : [];
                        } catch (e) {
                            container.innerHTML = `<div class="col-span-full text-center py-10 text-red-500 font-bold"><i class="fa-solid fa-triangle-exclamation mr-1"></i> Không thể tải dữ liệu: ${e.message}</div>`;
                            app.loadingBar.finish();
                            return;
                        }
                    }
                    if (app.help.data.length === 0) {
                        container.innerHTML = '<div class="col-span-full text-center py-10 text-muted-foreground font-medium">Chưa có bài viết hướng dẫn nào.</div>';
                    } else {
                        container.innerHTML = app.help.data.map(item => `
                            <div onclick="app.utils.navigate('/help/${app.utils.escapeJsAttr(item.id)}')" class="bg-card border border-border rounded-xl p-5 hover:shadow-md hover:border-ring transition-colors cursor-pointer flex flex-col h-full group">
                                <h3 class="font-bold text-base text-foreground mb-2 line-clamp-2 transition-colors">${app.utils.escapeHtml(item.title)}</h3>
                                <p class="text-xs text-muted-foreground line-clamp-3 mb-5 flex-1 leading-relaxed">${app.utils.escapeHtml(app.utils.stripMarkdown(item.summary))}</p>
                                <div class="flex items-center gap-2 mt-auto pt-2">
                                    <div class="help-icon-circle w-7 h-7 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-[10px] shrink-0 group-hover:bg-black group-hover:text-white transition-colors">
                                        <i class="fa-solid fa-file-lines"></i>
                                    </div>
                                    <span class="text-[10px] text-muted-foreground font-bold">${app.utils.escapeHtml(item.date)}</span>
                                </div>
                            </div>
                        `).join('');
                    }
                    app.loadingBar.finish();
                },
                scrollToHeading: (id) => {
                    const el = document.getElementById(id);
                    if (el) {
                        const headerOffset = 110; 
                        const elementPosition = el.getBoundingClientRect().top;
                        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                        window.scrollTo({
                            top: offsetPosition,
                            behavior: "smooth"
                        });
                    }
                },
                loadDetail: async (id) => {
                    app.views.switch('help-detail', false);
                    const container = document.getElementById('help-detail-container');
                    const loading = document.getElementById('help-detail-loading');
                    const tocBox = document.getElementById('help-toc-box');
                    const tocList = document.getElementById('help-toc-list');
                    container.classList.add('hidden');
                    tocBox.classList.add('hidden');
                    loading.classList.remove('hidden');
                    document.getElementById('help-breadcrumb-title').innerHTML = '<span class="tracker-dots tracker-dots-xs text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span>';
                    try {
                        let item = app.help.data.find(h => h.id === id);
                        if (!item) {
                            const res = await fetch(`/api/discord?type=help&id=${id}`);
                            if (!res.ok) throw new Error("Bài viết không tồn tại hoặc có lỗi xảy ra");
                            item = await res.json();
                        }
                        document.title = `${item.title} | VNBUSARCHIVE`;
                        document.getElementById('help-breadcrumb-title').innerText = item.title;
                        document.getElementById('help-detail-title').innerText = item.title;
                        document.getElementById('help-detail-author').innerText = item.authorName;
                        document.getElementById('help-detail-date').innerText = item.date;
                        const avatarEl = document.getElementById('help-detail-avatar');
                        avatarEl.src = item.authorAvatar;
                        const contentHtml = marked.parse(item.content || '');
                        const articleBody = document.getElementById('help-detail-body');
                        articleBody.innerHTML = DOMPurify.sanitize(contentHtml);
                        const firstH1 = articleBody.querySelector('h1');
                        if (firstH1) firstH1.remove();
                        const headings = articleBody.querySelectorAll('h2, h3, h4');
                        tocList.innerHTML = '';
                        tocBox.classList.remove('hidden'); 
                        if (headings.length === 0) {
                            tocList.innerHTML = '<li class="text-muted-foreground text-[13px] font-medium">Không có phân mục nội dung cụ thể.</li>';
                        } else {
                            headings.forEach((heading, index) => {
                                const targetId = `help-heading-${index}`;
                                heading.id = targetId;
                                const li = document.createElement('li');
                                const level = parseInt(heading.tagName.substring(1));
                                if (level === 3) li.classList.add('pl-4', 'text-[13px]', 'text-foreground');
                                else if (level === 4) li.classList.add('pl-8', 'text-[12px]', 'text-muted-foreground');
                                li.innerHTML = `<a href="javascript:void(0)" onclick="app.help.scrollToHeading('${targetId}')" class="hover:text-foreground hover:underline transition-colors flex items-start gap-2 leading-snug">
                                    <span class="text-foreground opacity-40 mt-[3px] shrink-0"><i class="fa-solid fa-angle-right text-[10px]"></i></span> 
                                    <span>${heading.innerText}</span>
                                </a>`;
                                tocList.appendChild(li);
                            });
                        }
                        loading.classList.add('hidden');
                        container.classList.remove('hidden');
                    } catch (e) {
                        loading.innerHTML = `<div class="text-red-500 font-bold"><i class="fa-solid fa-triangle-exclamation text-3xl mb-3"></i><p>${e.message}</p></div>`;
                    }
                    app.loadingBar.finish();
                },
                loadPolicy: async (slug) => {
                    const policy = app.help.policies.find(p => p.slug === slug);
                    if (!policy) { app.utils.navigate('/help'); return; }
                    app.views.switch('policy-detail', false);
                    const container = document.getElementById('policy-detail-container');
                    const loading = document.getElementById('policy-detail-loading');
                    container.classList.add('hidden');
                    loading.classList.remove('hidden');
                    loading.innerHTML = '<span class="tracker-dots mb-3 text-foreground" aria-hidden="true"><span></span><span></span><span></span></span><p class="font-medium">Đang tải tài liệu...</p>';
                    document.title = `${policy.title} | VNBUSARCHIVE`;
                    document.getElementById('policy-breadcrumb-title').innerText = policy.title;
                    document.getElementById('policy-detail-title').innerText = policy.title;
                    try {
                        const res = await fetch(`${policy.url}?v=${Date.now()}`);
                        if (!res.ok) throw new Error('Không thể tải nội dung tài liệu.');
                        let text = await res.text();
                        
                        try {
                            const fileName = policy.url.split('/').pop();
                            const commitRes = await fetch(`https://api.github.com/repos/hoyuuna/VNBUSARCHIVE/commits?path=doc/${fileName}&page=1&per_page=1`);
                            if (commitRes.ok) {
                                const commitData = await commitRes.json();
                                if (commitData && commitData.length > 0) {
                                    const commitHash = commitData[0].sha;
                                    const dateObj = new Date(commitData[0].commit.author.date);
                                    const formattedDate = ("0" + dateObj.getDate()).slice(-2) + "/" + ("0" + (dateObj.getMonth() + 1)).slice(-2) + "/" + dateObj.getFullYear();
                                    
                                    const updateBlock = `
                                        <div class="border border-border p-3 rounded-md mb-6 text-sm bg-card text-foreground font-medium">
                                            <i class="fa-solid fa-clock-rotate-left mr-2"></i>Thay đổi lần cuối: ${formattedDate} 
                                            <a href="https://github.com/hoyuuna/VNBUSARCHIVE/commits/main/doc/${fileName}" target="_blank" class="!text-foreground dark:!text-white underline hover:opacity-80 transition-opacity ml-1">(xem thay đổi)</a>
                                        </div>
                                    `;
                                    
                                    const body = document.getElementById('policy-detail-body');
                                    text = text.replace(/\*\*👉 LƯU Ý: Cập nhật lần cuối.*?\*\*\n*/, '');
                                    
                                    body.innerHTML = DOMPurify.sanitize(updateBlock, { ADD_ATTR: ['target'] }) + DOMPurify.sanitize(marked.parse(text));
                                    
                                    const firstH1 = body.querySelector('h1');
                                    if (firstH1) firstH1.remove();
                                    loading.classList.add('hidden');
                                    container.classList.remove('hidden');
                                    app.loadingBar.finish();
                                    return;
                                }
                            }
                        } catch(err) {}

                        text = text.replace(/\*\*👉 LƯU Ý: Cập nhật lần cuối.*?\*\*\n*/, '');
                        const body = document.getElementById('policy-detail-body');
                        body.innerHTML = DOMPurify.sanitize(marked.parse(text));
                        const firstH1 = body.querySelector('h1');
                        if (firstH1) firstH1.remove();
                        loading.classList.add('hidden');
                        container.classList.remove('hidden');
                    } catch (e) {
                        loading.innerHTML = `
                            <div class="text-red-500 font-bold"><i class="fa-solid fa-triangle-exclamation text-3xl mb-3"></i><p>Không thể tải nội dung tự động.</p></div>
                            <div class="text-center mt-3">
                                <a href="${policy.url.replace('raw.githubusercontent.com/hoyuuna', 'github.com/hoyuuna').replace('/refs/heads/', '/blob/')}" target="_blank" class="inline-flex items-center gap-1.5 bg-black text-white px-4 py-2 rounded-md font-bold transition text-[11px]">
                                    <i class="fa-solid fa-arrow-up-right-from-square text-sm"></i> Xem chi tiết
                                </a>
                            </div>
                        `;
                    }
                    app.loadingBar.finish();
                }
            },

    activeAnnouncements: [],

    contact: {
        currentPreviewId: null,
        isExternalLink: false,
        currentMethod: 'account_email', 
        init: () => {
            const form = document.getElementById('contact-form');
            if(form) form.reset();
            const topicInput = document.getElementById('contact-topic');
            if(topicInput) topicInput.value = "";
            const topicLabel = document.getElementById('contact-topic-label');
            if(topicLabel) {
                topicLabel.innerText = "-- Vui lòng chọn một chủ đề --";
                topicLabel.classList.remove('text-foreground');
            }
            document.querySelectorAll('#contact-topic-menu .filter-item').forEach(item => {
                item.classList.remove('selected');
            });
            if (app.contact._animTimeout) clearTimeout(app.contact._animTimeout);
            const dynamicArea = document.getElementById('contact-dynamic-area');
            if(dynamicArea) { dynamicArea.classList.add('hidden'); dynamicArea.classList.remove('fade-zoom-in'); }
            const directBanner = document.getElementById('contact-direct-links-banner');
            if(directBanner) directBanner.classList.remove('hidden');
            const noticeEl = document.getElementById('contact-incorrect-info-notice');
            if(noticeEl) { noticeEl.classList.add('hidden'); noticeEl.classList.remove('fade-zoom-in'); }
            app.contact.currentPreviewId = null;
            app.contact.isExternalLink = false;
            if (app.user && app.user.email) {
                app.contact.setMethod('account_email');
            } else {
                app.contact.setMethod('custom_email');
            }
            if (app.auth && app.auth.updateUUIDBox) app.auth.updateUUIDBox();
            const chk1 = document.getElementById('contact-declare-1');
            const chk2 = document.getElementById('contact-declare-2');
            if (chk1) chk1.checked = false;
            if (chk2) chk2.checked = false;
            app.contact.checkGuestNetwork();
        },
        networkEligible: true,
        checkGuestNetwork: async () => {
            const alertBox = document.getElementById('contact-guest-ip-alert');
            const alertText = document.getElementById('contact-guest-ip-alert-text');
            const btn = document.getElementById('btn-submit-contact');
            if (app.user) {
                app.contact.networkEligible = true;
                if (alertBox) alertBox.classList.add('hidden');
                if (btn) {
                    btn.disabled = false;
                    btn.classList.remove('opacity-50', 'cursor-not-allowed');
                }
                return;
            }
            const setAlertStyle = (isError) => {
                if (!alertBox) return;
                const icon = alertBox.querySelector('i');
                alertBox.classList.toggle('bg-red-50', isError);
                alertBox.classList.toggle('border-red-200', isError);
                alertBox.classList.toggle('bg-yellow-50', !isError);
                alertBox.classList.toggle('border-yellow-200', !isError);
                if (icon) {
                    icon.classList.toggle('text-red-600', isError);
                    icon.classList.toggle('text-yellow-600', !isError);
                }
                if (alertText) {
                    alertText.classList.toggle('text-red-800', isError);
                    alertText.classList.toggle('text-yellow-800', !isError);
                }
            };
            if (alertBox && alertText) {
                setAlertStyle(false);
                alertText.innerText = 'Lưu ý: Vì bạn chưa đăng nhập, hệ thống sẽ thu thập địa chỉ IP để xác minh người dùng và chống spam (chỉ dùng cho kiểm duyệt nội bộ).';
                alertBox.classList.remove('hidden');
            }
            try {
                const res = await fetch('/api/discord', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'contact_network_check' })
                });
                const data = await res.json();
                if (app.user) return;
                if (!data.eligible) {
                    app.contact.networkEligible = false;
                    setAlertStyle(true);
                    if (alertBox && alertText) {
                        alertText.innerText = data.reason || 'Không đủ điều kiện mạng. Yêu cầu sử dụng mạng Wi-Fi gia đình (không dùng 4G/5G, Proxy/VPN) hoặc đăng nhập tài khoản.';
                        alertBox.classList.remove('hidden');
                    }
                    if (btn) {
                        btn.disabled = true;
                        btn.classList.add('opacity-50', 'cursor-not-allowed');
                    }
                } else {
                    app.contact.networkEligible = true;
                    setAlertStyle(false);
                    if (btn) {
                        btn.disabled = false;
                        btn.classList.remove('opacity-50', 'cursor-not-allowed');
                    }
                }
            } catch (e) {
                console.warn('Lỗi kiểm tra điều kiện mạng:', e);
                app.contact.networkEligible = false;
                setAlertStyle(true);
                if (alertBox && alertText) {
                    alertText.innerText = 'Đã hết lượt báo cáo ẩn danh hoặc tạm thời không thể xác minh địa chỉ IP. Vui lòng tạo tài khoản / đăng nhập để tiếp tục hoặc thử lại sau.';
                    alertBox.classList.remove('hidden');
                }
                if (btn) {
                    btn.disabled = true;
                    btn.classList.add('opacity-50', 'cursor-not-allowed');
                }
            }
        },
        selectTopic: (value, label, el) => {
            document.getElementById('contact-topic').value = value;
            const labelEl = document.getElementById('contact-topic-label');
            labelEl.innerText = label;
            labelEl.classList.add('text-foreground');
            document.querySelectorAll('#contact-topic-menu .filter-item').forEach(item => {
                item.classList.remove('selected');
            });
            if (el) {
                el.classList.add('selected');
            }
            document.getElementById('contact-topic-menu').classList.remove('active');
            app.contact.onTopicChange();
        },
        onTopicChange: () => {
            const topic = document.getElementById('contact-topic').value;
            const dynamicArea = document.getElementById('contact-dynamic-area');
            const photoSection = document.getElementById('contact-photo-section');
            const originalWorkSection = document.getElementById('contact-original-work-section');
            const descLabel = document.getElementById('contact-desc-label');
            const extLinkBtn = document.getElementById('contact-external-link-toggle');
            const photoUrlInput = document.getElementById('contact-photo-url');
            if ((topic === 'appeal' || topic === 'account' || topic === 'bad_photo') && !app.user) {
                app.ui.showAlert("Chức năng này yêu cầu bạn phải đăng nhập vào hệ thống để xác thực.", () => {
                    app.utils.navigate('/auth');
                });
                app.contact.init(); 
                return;
            }
            const directBanner = document.getElementById('contact-direct-links-banner');
            const noticeEl = document.getElementById('contact-incorrect-info-notice');
            const bugNoticeEl = document.getElementById('contact-bug-notice');
            if (app.contact._animTimeout) clearTimeout(app.contact._animTimeout);
            if (topic === 'incorrect_info' || topic === 'bug') {
                if (dynamicArea) {
                    dynamicArea.classList.add('hidden');
                    dynamicArea.classList.remove('fade-zoom-in');
                }
                if (directBanner) directBanner.classList.add('hidden');
                
                if (noticeEl) noticeEl.classList.add('hidden');
                if (bugNoticeEl) bugNoticeEl.classList.add('hidden');
                
                const activeNotice = topic === 'incorrect_info' ? noticeEl : bugNoticeEl;
                
                if (activeNotice) {
                    activeNotice.classList.remove('hidden');
                    activeNotice.classList.remove('fade-zoom-in');
                    void activeNotice.offsetWidth;
                    activeNotice.classList.add('fade-zoom-in');
                    app.contact._animTimeout = setTimeout(() => {
                        activeNotice.classList.remove('fade-zoom-in');
                    }, 500);
                }
                return;
            } else {
                if (noticeEl) {
                    noticeEl.classList.add('hidden');
                    noticeEl.classList.remove('fade-zoom-in');
                }
                if (bugNoticeEl) {
                    bugNoticeEl.classList.add('hidden');
                    bugNoticeEl.classList.remove('fade-zoom-in');
                }
                if (dynamicArea) {
                    dynamicArea.classList.remove('hidden');
                    dynamicArea.classList.remove('fade-zoom-in');
                    void dynamicArea.offsetWidth;
                    dynamicArea.classList.add('fade-zoom-in');
                    app.contact._animTimeout = setTimeout(() => {
                        dynamicArea.classList.remove('fade-zoom-in');
                    }, 500);
                }
                if (directBanner) directBanner.classList.add('hidden');
            }
            photoUrlInput.value = '';
            const origWorkInput = document.getElementById('contact-original-work');
            if (origWorkInput) origWorkInput.value = '';
            const legalNameInput = document.getElementById('contact-legal-name');
            if (legalNameInput) legalNameInput.value = '';
            const commentNote = document.getElementById('contact-comment-note');
            if (commentNote) {
                if (topic === 'report_violation') commentNote.classList.remove('hidden');
                else commentNote.classList.add('hidden');
            }
            app.contact.currentPreviewId = null;
            app.contact.currentOrigPreviewId = null;
            app.contact.isExternalLink = false;
            document.getElementById('contact-photo-preview').classList.add('hidden');
            const userPreviewBox = document.getElementById('contact-user-preview');
            if(userPreviewBox) userPreviewBox.classList.add('hidden');
            document.getElementById('contact-photo-error').classList.add('hidden');
            const origPreview = document.getElementById('contact-orig-preview');
            const origUserPreview = document.getElementById('contact-orig-user-preview');
            const origErrBox = document.getElementById('contact-orig-error');
            if (origPreview) origPreview.classList.add('hidden');
            if (origUserPreview) origUserPreview.classList.add('hidden');
            if (origErrBox) origErrBox.classList.add('hidden');
            const copySection = document.getElementById('contact-copyright-type-section');
            const titleEl = document.getElementById('contact-content-title');
            const policySection = document.getElementById('contact-policy-violation-section');
            const privacySection = document.getElementById('contact-privacy-action-section');
            const descSection = document.getElementById('contact-desc-section');
            if (descSection) descSection.classList.remove('hidden');

            if (topic === 'copyright') {
                photoSection.classList.remove('hidden');
                originalWorkSection.classList.remove('hidden');
                if (copySection) copySection.classList.remove('hidden');
                if (policySection) policySection.classList.add('hidden');
                if (privacySection) privacySection.classList.add('hidden');
                if (titleEl) titleEl.innerHTML = 'Nội dung vi phạm <span class="text-red-500">*</span>';
                descLabel.innerHTML = 'Mô tả chi tiết vi phạm <span class="text-red-500">*</span>';
                const firstCopyItem = document.querySelector('#contact-copyright-menu .filter-item');
                app.contact.selectCopyrightType('internal', 'Ảnh của tôi bị đăng trái luật lên nền tảng', firstCopyItem);
            } 
            else if (topic === 'report_violation') {
                photoSection.classList.remove('hidden');
                originalWorkSection.classList.add('hidden');
                if (copySection) copySection.classList.add('hidden');
                if (policySection) policySection.classList.add('hidden');
                if (privacySection) privacySection.classList.add('hidden');
                if (titleEl) titleEl.innerHTML = 'Nội dung vi phạm <span class="text-red-500">*</span>';
                descLabel.innerHTML = 'Mô tả chi tiết vi phạm <span class="text-red-500">*</span>';
                photoUrlInput.placeholder = "Paste link ảnh / link hồ sơ user / link bình luận vào đây...";
            }
            else if (topic === 'policy_violation') {
                photoSection.classList.remove('hidden');
                originalWorkSection.classList.add('hidden');
                if (copySection) copySection.classList.add('hidden');
                if (policySection) policySection.classList.remove('hidden');
                if (privacySection) privacySection.classList.add('hidden');
                if (titleEl) titleEl.innerHTML = 'Tác phẩm trên VNBUSARCHIVE <span class="text-red-500">*</span>';
                descLabel.innerHTML = 'Mô tả chi tiết vi phạm <span class="text-red-500">*</span>';
                photoUrlInput.placeholder = "Paste link ảnh trên VNBUSARCHIVE vào đây...";
            }
            else if (topic === 'appeal') {
                photoSection.classList.remove('hidden');
                originalWorkSection.classList.add('hidden');
                if (copySection) copySection.classList.add('hidden');
                if (policySection) policySection.classList.add('hidden');
                if (privacySection) privacySection.classList.add('hidden');
                if (titleEl) titleEl.innerHTML = 'Nội dung liên quan <span class="text-red-500">*</span>';
                descLabel.innerHTML = 'Lý do bạn cho rằng ảnh hợp lệ <span class="text-red-500">*</span>';
                photoUrlInput.placeholder = "Paste link ảnh BỊ TỪ CHỐI của bạn vào đây...";
            } 
            else if (topic === 'bad_photo') {
                photoSection.classList.remove('hidden');
                originalWorkSection.classList.add('hidden');
                if (copySection) copySection.classList.add('hidden');
                if (policySection) policySection.classList.add('hidden');
                if (privacySection) privacySection.classList.add('hidden');
                if (titleEl) titleEl.innerHTML = 'Nội dung liên quan <span class="text-red-500">*</span>';
                descLabel.innerHTML = 'Mô tả chi tiết <span class="text-red-500">*</span>';
                photoUrlInput.placeholder = "Paste link ảnh VNBUSARCHIVE chưa đạt chuẩn vào đây...";
            } 
            else if (topic === 'privacy') {
                photoSection.classList.remove('hidden');
                originalWorkSection.classList.add('hidden');
                if (copySection) copySection.classList.add('hidden');
                if (policySection) policySection.classList.add('hidden');
                if (privacySection) privacySection.classList.remove('hidden');
                if (descSection) descSection.classList.add('hidden');
                if (titleEl) titleEl.innerHTML = 'Nội dung liên quan <span class="text-red-500">*</span>';
                photoUrlInput.placeholder = "Paste link ảnh VNBUSARCHIVE vào đây...";
                const firstPrivacyItem = document.querySelector('#contact-privacy-action-menu .filter-item');
                if (app.contact.selectPrivacyAction) app.contact.selectPrivacyAction('blur', 'Che mờ các khuôn mặt xuất hiện trong ảnh', firstPrivacyItem);
            }
            else {
                photoSection.classList.add('hidden');
                originalWorkSection.classList.add('hidden');
                if (copySection) copySection.classList.add('hidden');
                if (policySection) policySection.classList.add('hidden');
                if (privacySection) privacySection.classList.add('hidden');
                if (titleEl) titleEl.innerHTML = 'Nội dung liên quan <span class="text-red-500">*</span>';
                descLabel.innerHTML = 'Mô tả chi tiết vấn đề <span class="text-red-500">*</span>';
            }
            if (topic !== 'copyright') {
                app.contact.applySourcePrefill(topic);
            }
        },
        _sourceContext: null,
        applySourcePrefill: (topic) => {
            const ctx = app.contact._sourceContext;
            if (!ctx || !ctx.url) return;
            const activeTopic = topic || document.getElementById('contact-topic')?.value || '';
            const photoUrlInput = document.getElementById('contact-photo-url');
            const origWorkInput = document.getElementById('contact-original-work');

            if (ctx.type === 'photo') {
                if (activeTopic === 'copyright') {
                    const cType = document.getElementById('contact-copyright-type')?.value || 'internal';
                    if (cType === 'external') {
                        if (origWorkInput) {
                            origWorkInput.value = ctx.url;
                            if (typeof app.contact.onOrigWorkInput === 'function') app.contact.onOrigWorkInput();
                        }
                    } else if (photoUrlInput) {
                        photoUrlInput.value = ctx.url;
                        if (typeof app.contact.onLinkInput === 'function') app.contact.onLinkInput();
                    }
                } else if (['report_violation', 'policy_violation', 'appeal', 'bad_photo', 'privacy'].includes(activeTopic)) {
                    if (photoUrlInput) {
                        photoUrlInput.value = ctx.url;
                        if (typeof app.contact.onLinkInput === 'function') app.contact.onLinkInput();
                    }
                }
            } else if (ctx.type === 'user') {
                if (activeTopic === 'report_violation' && photoUrlInput) {
                    photoUrlInput.value = ctx.url;
                    if (typeof app.contact.onLinkInput === 'function') app.contact.onLinkInput();
                }
            }
        },
        selectPrivacyAction: (val, label, el) => {
            const typeInput = document.getElementById('contact-privacy-action');
            if (typeInput) typeInput.value = val;
            const labelEl = document.getElementById('contact-privacy-action-label');
            if (labelEl) {
                labelEl.innerText = label;
                labelEl.classList.add('text-foreground');
            }
            document.querySelectorAll('#contact-privacy-action-menu .filter-item').forEach(item => {
                item.classList.remove('selected');
            });
            if (el) el.classList.add('selected');
            const menuEl = document.getElementById('contact-privacy-action-menu');
            if (menuEl) menuEl.classList.remove('active');
        },
        selectCopyrightType: (val, label, el) => {
            if (val === 'external' && !app.user) {
                const menuEl = document.getElementById('contact-copyright-menu');
                if (menuEl) menuEl.classList.remove('active');
                app.ui.showAlert("Chức năng này yêu cầu bạn phải đăng nhập vào hệ thống để xác thực quyền sở hữu.", () => {
                    app.utils.navigate('/auth');
                });
                return;
            }
            const typeInput = document.getElementById('contact-copyright-type');
            if (typeInput) typeInput.value = val;
            const labelEl = document.getElementById('contact-copyright-label');
            if (labelEl) {
                labelEl.innerText = label;
                labelEl.classList.add('text-foreground');
            }
            document.querySelectorAll('#contact-copyright-menu .filter-item').forEach(item => {
                item.classList.remove('selected');
            });
            if (el) el.classList.add('selected');
            const menuEl = document.getElementById('contact-copyright-menu');
            if (menuEl) menuEl.classList.remove('active');
            app.contact.isExternalLink = (val === 'external');
            const photoUrlInput = document.getElementById('contact-photo-url');
            const origWorkInput = document.getElementById('contact-original-work');
            const preview = document.getElementById('contact-photo-preview');
            const userPreview = document.getElementById('contact-user-preview');
            const errBox = document.getElementById('contact-photo-error');
            const origPreview = document.getElementById('contact-orig-preview');
            const origErrBox = document.getElementById('contact-orig-error');
            if (photoUrlInput) photoUrlInput.value = '';
            if (origWorkInput) origWorkInput.value = '';
            if (preview) preview.classList.add('hidden');
            if (userPreview) userPreview.classList.add('hidden');
            if (errBox) errBox.classList.add('hidden');
            if (origPreview) origPreview.classList.add('hidden');
            if (origErrBox) origErrBox.classList.add('hidden');
            app.contact.currentPreviewId = null;
            app.contact.currentOrigPreviewId = null;
            if (val === 'internal') {
                if (photoUrlInput) photoUrlInput.placeholder = "Paste link ảnh vào đây (VD: vnbusarchive.io.vn/photo/123)";
                if (origWorkInput) origWorkInput.placeholder = "Link ảnh gốc, link bài đăng gốc của bạn...";
            } else {
                if (photoUrlInput) photoUrlInput.placeholder = "Nhập link bài đăng/video vi phạm trên nền tảng bên ngoài (Facebook, TikTok...)";
                if (origWorkInput) origWorkInput.placeholder = "Paste link ảnh trên VNBUSARCHIVE vào đây (VD: vnbusarchive.io.vn/photo/123)";
            }
            app.contact.applySourcePrefill('copyright');
        },
        _linkReqToken: 0,
        _origReqToken: 0,
        _renderPhotoBannerPreview: (previewBox, photos, isLoading = false) => {
            if (!previewBox) return;
            if (isLoading) {
                previewBox.innerHTML = `
                    <div class="relative w-full max-w-sm aspect-[4/3] rounded-xl overflow-hidden shadow-sm border border-border bg-muted animate-pulse"></div>
                `;
                previewBox.classList.remove('hidden');
                return;
            }
            const list = Array.isArray(photos) ? photos : [];
            if (list.length === 0) {
                previewBox.classList.add('hidden');
                return;
            }
            const count = list.length;
            const visiblePhotos = list.slice(0, 9);
            const extraCount = count - visiblePhotos.length;

            let gridClass = 'grid grid-cols-1';
            if (count === 2) gridClass = 'grid grid-cols-2';
            else if (count === 3 || count === 4) gridClass = 'grid grid-cols-2 grid-rows-2';
            else if (count === 5 || count === 6) gridClass = 'grid grid-cols-3 grid-rows-2';
            else if (count >= 7) gridClass = 'grid grid-cols-3 grid-rows-3';

            const tilesHtml = visiblePhotos.map((p, idx) => {
                let spanCls = '';
                if (count === 3 && idx === 0) spanCls = 'row-span-2';
                else if (count === 5 && idx === 0) spanCls = 'col-span-2';
                const isLastWithExtra = (idx === visiblePhotos.length - 1 && extraCount > 0);
                return `
                    <div class="relative w-full h-full overflow-hidden bg-muted ${spanCls}">
                        <img src="${app.utils.escapeAttr(p.proxyUrl)}" decoding="async" alt="" class="w-full h-full object-cover object-center block">
                        ${isLastWithExtra ? `<div class="absolute inset-0 bg-black/55 flex items-center justify-center text-white font-bold text-lg">+${extraCount}</div>` : ''}
                    </div>
                `;
            }).join('');

            const uniqueUploaders = [...new Set(list.map(p => (p.uploaderName || 'Ẩn danh').trim()).filter(Boolean))];
            const uploadersText = uniqueUploaders.join(', ');
            const platesText = list.map(p => app.utils.displayPlate(p.license_plate || '')).filter(Boolean).join(', ');

            previewBox.innerHTML = `
                <div class="vehicle-hero-banner relative w-full max-w-sm aspect-[4/3] rounded-xl overflow-hidden shadow-sm border border-border bg-muted">
                    <div class="absolute inset-0 ${gridClass} gap-0.5 bg-background/60">
                        ${tilesHtml}
                    </div>
                    <div class="vehicle-hero-fade pointer-events-none absolute inset-x-0 bottom-0 h-3/4 z-10"></div>
                    <div class="absolute inset-x-0 bottom-0 p-3.5 pt-10 z-20 flex flex-col items-start justify-end pointer-events-none">
                        <p class="text-[11px] text-white/85 font-bold mb-0.5 truncate max-w-full" style="text-shadow: 0 1px 2px rgba(0,0,0,0.45);">${app.utils.escapeHtml(uploadersText)}</p>
                        <p class="text-lg sm:text-xl font-bold text-white tracking-tight leading-tight truncate max-w-full" style="text-shadow: 0 1px 2px rgba(0,0,0,0.45);">${app.utils.escapeHtml(platesText)}</p>
                    </div>
                </div>
            `;
            previewBox.classList.remove('hidden');
        },
        onLinkInput: async () => {
            const topic = document.getElementById('contact-topic').value;
            const url = document.getElementById('contact-photo-url').value.trim();
            const commentNote = document.getElementById('contact-comment-note');
            if (commentNote) {
                if (url || topic !== 'report_violation') commentNote.classList.add('hidden');
                else commentNote.classList.remove('hidden');
            }
            const previewBox = document.getElementById('contact-photo-preview');
            const userPreviewBox = document.getElementById('contact-user-preview');
            const errBox = document.getElementById('contact-photo-error');
            const errTxt = document.getElementById('contact-photo-err-txt');
            const imgEl = document.getElementById('contact-preview-img');
            if (app.contact.isExternalLink || !url) {
                previewBox.classList.add('hidden');
                if (userPreviewBox) userPreviewBox.classList.add('hidden');
                errBox.classList.add('hidden');
                app.contact.currentPreviewId = null;
                return;
            }

            const tokens = url.split(',').map(s => s.trim()).filter(Boolean);

            // Single user profile link (for report_violation)
            const userMatch = (topic === 'report_violation' && tokens.length === 1)
                ? (tokens[0].match(/\/user\/([^\/\?#]+)/i) || tokens[0].match(/\/profile/i))
                : null;
            if (userMatch) {
                previewBox.classList.add('hidden');
                errBox.classList.add('hidden');
                let targetUsername = userMatch[1] ? decodeURIComponent(userMatch[1]) : (app.username || '');
                if (!targetUsername) return;
                try {
                    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUsername);
                    let query = window.sb.from('profiles').select('id, username, avatar_url, role, subroles, reputation_score, created_at');
                    if (isUuid) {
                        query = query.eq('id', targetUsername);
                    } else {
                        query = query.eq('username', targetUsername);
                    }
                    const { data: uData, error: uErr } = await query.single();
                    if (uErr || !uData) throw new Error("Hồ sơ người dùng không tồn tại.");
                    const { count } = await window.sb.from('photos').select('*', { count: 'exact', head: true }).eq('uploader_id', uData.id).eq('status', 'approved');
                    const avatarSrc = uData.avatar_url ? app.utils.getProxiedUrl(uData.avatar_url.replace(/"/g, ''), 'avatar.jpg', 'avatar') : 'https://files.catbox.moe/zzh1q1.png';
                    const badges = app.utils.getBadgesHTML(uData.id, uData.role, uData.subroles, true, uData);
                    document.getElementById('contact-preview-user-avatar').src = avatarSrc;
                    document.getElementById('contact-preview-user-name').innerHTML = `${uData.username} ${badges}`;
                    document.getElementById('contact-preview-user-stats').innerText = `${count || 0} ảnh đã đăng trên hệ thống`;
                    if (userPreviewBox) userPreviewBox.classList.remove('hidden');
                    app.contact.currentPreviewId = 'user:' + uData.username;
                } catch (err) {
                    if (userPreviewBox) userPreviewBox.classList.add('hidden');
                    app.contact.currentPreviewId = null;
                    errTxt.innerText = err.message;
                    errBox.classList.remove('hidden');
                }
                return;
            }

            if (userPreviewBox) userPreviewBox.classList.add('hidden');

            const parsedIds = [];
            let hasInvalid = false;
            for (const tk of tokens) {
                const m = tk.match(/\/photo\/(\d+)/i);
                if (!m) {
                    hasInvalid = true;
                    break;
                }
                if (!parsedIds.includes(m[1])) parsedIds.push(m[1]);
            }
            if (hasInvalid || parsedIds.length === 0) {
                previewBox.classList.add('hidden');
                if (topic === 'report_violation' && tokens.length === 1) {
                    errBox.classList.add('hidden');
                    app.contact.currentPreviewId = null;
                    return;
                }
                errTxt.innerText = "Đường dẫn không hợp lệ. Vui lòng copy đúng link ảnh VNBUSARCHIVE (ngăn cách nhiều link bằng dấu phẩy).";
                errBox.classList.remove('hidden');
                app.contact.currentPreviewId = null;
                return;
            }
            if (parsedIds.length > 15) {
                previewBox.classList.add('hidden');
                errTxt.innerText = "Tối đa 15 ảnh trong một yêu cầu.";
                errBox.classList.remove('hidden');
                app.contact.currentPreviewId = null;
                return;
            }

            const reqToken = ++app.contact._linkReqToken;
            errBox.classList.add('hidden');
            app.contact._renderPhotoBannerPreview(previewBox, [], true);
            try {
                const { data: rows, error } = await window.sb
                    .from('photos')
                    .select('id, url, status, uploader_id, license_plate, operator, profiles(username)')
                    .in('id', parsedIds);
                if (reqToken !== app.contact._linkReqToken) return;
                if (error) throw error;
                const byId = new Map((rows || []).map(r => [String(r.id), r]));
                const ordered = [];
                for (const pid of parsedIds) {
                    const row = byId.get(String(pid));
                    if (!row) throw new Error(`Ảnh #${pid} không tồn tại trên hệ thống.`);
                    if (topic === 'appeal') {
                        if (row.status !== 'denied') throw new Error(`Kháng cáo thất bại: Ảnh #${pid} KHÔNG ở trạng thái Bị từ chối.`);
                        if (row.uploader_id !== app.user.id) throw new Error(`Kháng cáo thất bại: Ảnh #${pid} không phải là ảnh do bạn đăng tải.`);
                    } else if (topic === 'policy_violation') {
                        if (row.status !== 'approved') throw new Error(`Ảnh #${pid} chưa được duyệt trên hệ thống.`);
                    }
                    const proxyUrl = app.utils.getProxiedUrl(row.url, 'preview.jpg', 'thumb');
                    if (!proxyUrl || proxyUrl === 'SANDBOX_DELETED') {
                        throw new Error(`Ảnh #${pid} đã bị xóa khỏi hệ thống.`);
                    }
                    ordered.push({
                        id: String(row.id),
                        proxyUrl,
                        license_plate: row.license_plate,
                        uploaderName: row.profiles?.username || 'Ẩn danh'
                    });
                }
                app.contact.currentPreviewId = ordered.map(p => p.id).join(',');
                app.contact._renderPhotoBannerPreview(previewBox, ordered, false);
            } catch (err) {
                if (reqToken !== app.contact._linkReqToken) return;
                previewBox.classList.add('hidden');
                app.contact.currentPreviewId = null;
                errTxt.innerText = err.message || 'Không thể tải thông tin ảnh.';
                errBox.classList.remove('hidden');
            }
        },
        onOrigWorkInput: async () => {
            const url = document.getElementById('contact-original-work').value.trim();
            const previewBox = document.getElementById('contact-orig-preview');
            const errBox = document.getElementById('contact-orig-error');
            const errTxt = document.getElementById('contact-orig-err-txt');
            if (!app.contact.isExternalLink || !url) {
                if (previewBox) previewBox.classList.add('hidden');
                if (errBox) errBox.classList.add('hidden');
                app.contact.currentOrigPreviewId = null;
                return;
            }

            const tokens = url.split(',').map(s => s.trim()).filter(Boolean);
            const parsedIds = [];
            let hasInvalid = false;
            for (const tk of tokens) {
                const m = tk.match(/\/photo\/(\d+)/i);
                if (!m) { hasInvalid = true; break; }
                if (!parsedIds.includes(m[1])) parsedIds.push(m[1]);
            }
            if (hasInvalid || parsedIds.length === 0) {
                if (previewBox) previewBox.classList.add('hidden');
                errTxt.innerText = "Đường dẫn không hợp lệ. Vui lòng copy đúng link ảnh VNBUSARCHIVE (ngăn cách nhiều link bằng dấu phẩy).";
                if (errBox) errBox.classList.remove('hidden');
                app.contact.currentOrigPreviewId = null;
                return;
            }
            if (parsedIds.length > 15) {
                if (previewBox) previewBox.classList.add('hidden');
                errTxt.innerText = "Tối đa 15 ảnh trong một yêu cầu.";
                if (errBox) errBox.classList.remove('hidden');
                app.contact.currentOrigPreviewId = null;
                return;
            }
            const reqToken = ++app.contact._origReqToken;
            if (errBox) errBox.classList.add('hidden');
            app.contact._renderPhotoBannerPreview(previewBox, [], true);
            try {
                const { data: rows, error } = await window.sb
                    .from('photos')
                    .select('id, url, status, uploader_id, license_plate, operator, profiles(username)')
                    .in('id', parsedIds);
                if (reqToken !== app.contact._origReqToken) return;
                if (error) throw error;
                const byId = new Map((rows || []).map(r => [String(r.id), r]));
                const ordered = [];
                for (const pid of parsedIds) {
                    const row = byId.get(String(pid));
                    if (!row) throw new Error(`Ảnh #${pid} không tồn tại trên hệ thống.`);
                    if (!app.user || row.uploader_id !== app.user.id) {
                        throw new Error(`Ảnh #${pid} không phải là ảnh do bạn đăng tải! Vui lòng chỉ chọn link ảnh của chính bạn trên hệ thống.`);
                    }
                    const proxyUrl = app.utils.getProxiedUrl(row.url, 'preview.jpg', 'thumb');
                    if (!proxyUrl || proxyUrl === 'SANDBOX_DELETED') {
                        throw new Error(`Ảnh #${pid} đã bị xóa khỏi hệ thống.`);
                    }
                    ordered.push({
                        id: String(row.id),
                        proxyUrl,
                        license_plate: row.license_plate,
                        uploaderName: row.profiles?.username || 'Ẩn danh'
                    });
                }
                app.contact.currentOrigPreviewId = ordered.map(p => p.id).join(',');
                app.contact._renderPhotoBannerPreview(previewBox, ordered, false);
            } catch (err) {
                if (reqToken !== app.contact._origReqToken) return;
                if (previewBox) previewBox.classList.add('hidden');
                app.contact.currentOrigPreviewId = null;
                errTxt.innerText = err.message || 'Không thể tải thông tin ảnh.';
                if (errBox) errBox.classList.remove('hidden');
            }
        },
        setMethod: (method) => {
            if (method === 'account_email' && (!app.user || !app.user.email)) {
                method = 'custom_email';
            }
            app.contact.currentMethod = method;
            const methods = ['account_email', 'custom_email'];
            const input = document.getElementById('contact-method-value');
            const subText = document.getElementById('method-account-email-sub');
            const accountBox = document.getElementById('method-box-account_email');
            if (accountBox) {
                if (app.user && app.user.email) {
                    accountBox.classList.remove('opacity-50', 'pointer-events-none', 'bg-muted', 'border-border', 'text-muted-foreground');
                    if (subText) subText.innerText = `(${app.user.email})`;
                } else {
                    accountBox.classList.add('opacity-50', 'pointer-events-none');
                    if (subText) subText.innerText = "(Chưa đăng nhập)";
                }
            }
            methods.forEach(m => {
                const box = document.getElementById(`method-box-${m}`);
                if (box) {
                    const isDisabledAccount = (m === 'account_email' && (!app.user || !app.user.email));
                    if (m === method) {
                        box.className = "cursor-pointer bg-black text-white border-black border-2 rounded-xl p-3 text-center transition-colors shadow-sm flex flex-col items-center justify-center " + (isDisabledAccount ? 'opacity-50 pointer-events-none' : '');
                    } else {
                        box.className = "cursor-pointer bg-card text-foreground border-border border hover:border-ring rounded-xl p-3 text-center transition-colors shadow-sm flex flex-col items-center justify-center " + (isDisabledAccount ? 'opacity-50 pointer-events-none bg-muted border-border text-muted-foreground' : '');
                    }
                }
            });
            if (method === 'account_email') {
                input.value = (app.user && app.user.email) ? app.user.email : '';
                input.disabled = true;
                input.placeholder = "Email của tài khoản";
            } else {
                if (input.disabled) input.value = '';
                input.disabled = false;
                input.placeholder = "Nhập địa chỉ email của bạn (VD: name@example.com)";
            }
        },
        submit: async (e) => {
            e.preventDefault();
            const topic = document.getElementById('contact-topic').value;
            const desc = document.getElementById('contact-description').value.trim();
            const method = app.contact.currentMethod;
            const methodVal = document.getElementById('contact-method-value').value.trim();
            const originalWork = document.getElementById('contact-original-work')?.value.trim();
            const legalName = document.getElementById('contact-legal-name')?.value.trim();
            const btn = document.getElementById('btn-submit-contact');
            if (!app.user && app.contact.networkEligible === false) {
                const reasonMsg = document.getElementById('contact-guest-ip-alert-text')?.innerText || 'Không đủ điều kiện mạng. Yêu cầu sử dụng Wi-Fi gia đình (không dùng 4G/5G, Proxy/VPN) hoặc đăng nhập tài khoản.';
                return app.ui.showAlert(reasonMsg, null, null, { title: 'Không đủ điều kiện mạng', isError: true });
            }
            if (!topic) return app.ui.showAlert("Vui lòng chọn Chủ đề cần hỗ trợ!");
            if ((topic === 'appeal' || topic === 'account' || topic === 'bad_photo') && !app.user) {
                return app.ui.showAlert("Chức năng này yêu cầu bạn phải đăng nhập vào hệ thống để xác thực.", () => {
                    app.utils.navigate('/auth');
                });
            }
            const chk1 = document.getElementById('contact-declare-1');
            const chk2 = document.getElementById('contact-declare-2');
            if ((chk1 && !chk1.checked) || (chk2 && !chk2.checked)) {
                return app.ui.showAlert("Vui lòng xác nhận và đồng ý với các mục tuyên bố cam kết bắt buộc!");
            }
            if (topic === 'copyright' || topic === 'appeal' || topic === 'report_violation' || topic === 'bad_photo' || topic === 'policy_violation' || topic === 'privacy') {
                if (!app.contact.isExternalLink && !app.contact.currentPreviewId && !(topic === 'report_violation' && document.getElementById('contact-photo-url').value.trim())) {
                    const msg = (topic === 'report_violation') ? "Vui lòng nhập Link ảnh / bình luận / hồ sơ hợp lệ." : "Vui lòng nhập Link ảnh VNBUSARCHIVE hợp lệ.";
                    return app.ui.showAlert(msg);
                }
                if (app.contact.isExternalLink && !document.getElementById('contact-photo-url').value.trim()) {
                    return app.ui.showAlert("Vui lòng nhập Link bài đăng/video vi phạm hợp lệ.");
                }
                if (topic === 'copyright') {
                    if (!legalName) {
                        return app.ui.showAlert("Vui lòng nhập Họ và tên hợp pháp của bạn.");
                    }
                    if (!originalWork) {
                        return app.ui.showAlert("Vui lòng nhập Link minh chứng / tác phẩm gốc của bạn.");
                    }
                    if (app.contact.isExternalLink && !app.contact.currentOrigPreviewId) {
                        return app.ui.showAlert("Vui lòng nhập Link minh chứng VNBUSARCHIVE hợp lệ (ảnh do chính bạn đăng tải trên hệ thống).");
                    }
                }
                if (topic === 'policy_violation') {
                    if (!document.getElementById('contact-policy-content').value.trim()) {
                        return app.ui.showAlert("Vui lòng nhập Link nội dung vi phạm.");
                    }
                }
            }
            if (topic !== 'privacy' && (!desc || desc.length < 10)) return app.ui.showAlert("Vui lòng mô tả chi tiết vấn đề (Ít nhất 10 ký tự).");
            if (!methodVal) return app.ui.showAlert("Vui lòng nhập địa chỉ email để chúng tôi có thể phản hồi.");
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(methodVal)) {
                return app.ui.showAlert("Email không hợp lệ.");
            }
            let captchaResponse;
            try {
                captchaResponse = await app.captcha.request();
            } catch (err) {
                if (err.message !== "CAPTCHA_CANCELLED") app.ui.showAlert("Lỗi xác thực Captcha.");
                return;
            }
            const origHTML = btn.innerHTML;
            btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang lưu thông tin...';
            btn.disabled = true;
            const payload = {
                action: 'contact_submit',
                topic: topic,
                description: desc,
                contactMethod: method,
                contactInfo: methodVal,
                captcha: captchaResponse,
                userId: app.user ? app.user.id : null,
                userName: app.username || 'Khách (Chưa đăng nhập)',
                photoId: (topic === 'copyright' || topic === 'appeal' || topic === 'report_violation' || topic === 'bad_photo' || topic === 'policy_violation' || topic === 'privacy') ? (!app.contact.isExternalLink ? app.contact.currentPreviewId : null) : null,
                externalLink: (topic === 'copyright' || topic === 'appeal' || topic === 'report_violation' || topic === 'bad_photo' || topic === 'policy_violation' || topic === 'privacy') ? ((app.contact.isExternalLink || (topic === 'report_violation' && !app.contact.currentPreviewId)) ? document.getElementById('contact-photo-url').value.trim() : null) : null,
                originalWork: (topic === 'copyright') ? (app.contact.isExternalLink && app.contact.currentOrigPreviewId ? String(app.contact.currentOrigPreviewId).split(',').map(id => `https://www.vnbusarchive.io.vn/photo/${id.trim()}`).join('\n') : (originalWork || null)) : null,
                legalName: (topic === 'copyright') ? (legalName || null) : null,
                copyrightType: (topic === 'copyright') ? (document.getElementById('contact-copyright-type')?.value || 'internal') : null,
                policyContent: (topic === 'policy_violation') ? document.getElementById('contact-policy-content').value.trim() : null,
                privacyAction: (topic === 'privacy') ? (document.getElementById('contact-privacy-action')?.value || 'blur') : null
            };
            try {
                const reqOpts = {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                };
                if (app.user) {
                    const { data: { session } } = await window.sb.auth.getSession();
                    if (session) reqOpts.headers['Authorization'] = `Bearer ${session.access_token}`;
                }
                const res = await fetch('/api/discord', reqOpts);
                const data = await res.json();
                if (!res.ok) {
                    const errObj = new Error(data.error || "Gửi thất bại.");
                    if (data.emailFailed) errObj.isEmailFailed = true;
                    throw errObj;
                }
                const msgDetail = data.ticketId
                    ? `Yêu cầu (ID: ${data.ticketId}) đã được ghi nhận và email xác nhận đã được gửi. Chúng tôi sẽ phản hồi sau 6-24 giờ.`
                    : 'Ban Quản Trị đã ghi nhận thông tin và sẽ sớm phản hồi cho bạn.';
                app.toast.show('success', 'Đã gửi yêu cầu', msgDetail);
                app.contact._sourceContext = null;
                app.contact.init(); 
            } catch (err) {
                app.ui.showAlert(err.isEmailFailed ? err.message : ("Lỗi hệ thống: " + err.message));
            } finally {
                btn.innerHTML = origHTML;
                btn.disabled = (!app.user && app.contact.networkEligible === false);
            }
        },
        _quickState: {
            context: 'photo',
            topic: null,
            privacyAction: 'blur',
            copyrightType: 'internal',
            emailMethod: 'account_email',
            targetUrl: '',
            photoId: null,
            profileLabel: '',
            commentId: null,
            commentAuthor: '',
            commentSnippet: ''
        },
        openPreviousSupport: () => {
            if (!app.user) {
                return app.ui.showAlert("Vui lòng đăng nhập để xem lịch sử hỗ trợ trước đây của bạn.", () => {
                    app.utils.navigate('/auth');
                });
            }
            app.views._pendingScrollToRequests = true;
            if (window.location.pathname === '/profile') {
                const sec = document.getElementById('my-requests-section');
                if (sec && !sec.classList.contains('hidden')) {
                    app.views._pendingScrollToRequests = false;
                    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
                } else {
                    app.views.fetchProfileRequests(1);
                }
            } else {
                app.utils.navigate('/profile');
            }
        },
        openQuickReport: (context = 'photo', meta = null) => {
            // Beta-First Gate: chỉ user beta mới mở popup báo cáo nhanh; user stable giữ nguyên luồng /contact cũ
            if (!app.beta || typeof app.beta.has !== 'function' || !app.beta.has('quick_report_popup')) {
                return app.views.loadContact();
            }
            const modal = document.getElementById('quick-report-modal');
            const content = document.getElementById('quick-report-content');
            if (!modal || !content) return app.views.loadContact();

            const st = app.contact._quickState;
            st.context = context;
            st.topic = null;
            st.privacyAction = 'blur';
            st.photoId = null;
            st.targetUrl = '';
            st.profileLabel = '';
            st.commentId = null;
            st.commentAuthor = '';
            st.commentSnippet = '';

            const titleEl = document.getElementById('qr-modal-title');
            const subEl = document.getElementById('qr-modal-subtitle');
            const previewEl = document.getElementById('qr-target-preview');
            const topicsEl = document.getElementById('qr-step-topics');
            const formEl = document.getElementById('qr-step-form');

            if (formEl) { formEl.reset(); formEl.classList.add('hidden'); }
            if (topicsEl) topicsEl.classList.remove('hidden');

            const buildUrl = (p) => (app.utils && app.utils.getShortUrl)
                ? app.utils.getShortUrl(p)
                : `https://www.vnbusarchive.io.vn${p}`;

            let topics = [];
            if (context === 'photo' && app.currentPhoto) {
                const photo = app.currentPhoto;
                st.photoId = String(photo.id);
                st.targetUrl = buildUrl(`/photo/${photo.id}`);
                if (titleEl) titleEl.innerHTML = '<i class="fa-solid fa-flag text-muted-foreground shrink-0"></i><span class="truncate">Báo cáo ảnh này</span>';
                if (subEl) subEl.textContent = 'Chọn lý do phù hợp để gửi nhanh tới quản trị viên';
                if (previewEl) {
                    const thumb = app.utils.getProxiedUrl(photo.url, 'preview.jpg', 'thumb');
                    const plateTxt = app.utils.escapeHtml(app.utils.displayPlate(photo.license_plate || '---'));
                    const uploaderTxt = app.utils.escapeHtml(photo.profiles?.username || 'Ẩn danh');
                    previewEl.innerHTML = `
                        <img src="${thumb}" alt="Preview" class="w-14 h-11 rounded-md object-cover border border-border shrink-0 bg-card">
                        <div class="min-w-0 flex-1">
                            <div class="text-xs font-bold text-foreground truncate">${plateTxt} <span class="text-muted-foreground font-mono font-normal">#${photo.id}</span></div>
                            <div class="text-[11px] text-muted-foreground truncate">Tác giả: ${uploaderTxt}</div>
                        </div>
                    `;
                    previewEl.classList.remove('hidden');
                }
                topics = [
                    { id: 'report_violation', icon: 'fa-triangle-exclamation', title: 'Báo cáo ảnh / bình luận vi phạm', desc: 'Nội dung không phù hợp, spam hoặc trái chuẩn cộng đồng' },
                    { id: 'bad_photo', icon: 'fa-image', title: 'Ảnh chưa đạt chuẩn kiểm duyệt', desc: 'Mờ, cắt xén hỏng, sai góc chụp hoặc chất lượng kém', auth: true },
                    { id: 'privacy', icon: 'fa-user-shield', title: 'Khiếu nại quyền riêng tư', desc: 'Yêu cầu che mờ khuôn mặt hoặc gỡ ảnh liên quan tới bạn' },
                    { id: 'copyright', icon: 'fa-copyright', title: 'Báo cáo vi phạm bản quyền ảnh', desc: 'Ảnh của bạn bị đăng trái phép lên nền tảng hoặc bên ngoài' },
                    { id: 'policy_violation', icon: 'fa-scale-balanced', title: 'Báo cáo sử dụng ảnh sai mục đích', desc: 'Ảnh trên VNBUSARCHIVE bị lấy sử dụng sai điều khoản' },
                    { id: 'incorrect_info', icon: 'fa-pen-to-square', title: 'Sai thông tin ảnh / xe / lịch sử', desc: 'Gửi đề xuất chỉnh sửa trực tiếp ngay tại trang ảnh' }
                ];
                if (photo.status === 'denied' && app.user && photo.uploader_id === app.user.id) {
                    topics.unshift({ id: 'appeal', icon: 'fa-gavel', title: 'Kháng cáo ảnh bị từ chối', desc: 'Gửi lý do để đội ngũ xem xét lại quyết định từ chối', auth: true });
                }
            } else if (context === 'comment') {
                const cMeta = meta || {};
                const photoId = cMeta.photoId ? String(cMeta.photoId) : (app.currentPhoto ? String(app.currentPhoto.id) : null);
                const commentId = cMeta.commentId ? String(cMeta.commentId) : '';
                const authorName = cMeta.authorName ? String(cMeta.authorName) : 'Người dùng';
                const avatarSrc = cMeta.avatar ? String(cMeta.avatar) : 'https://files.catbox.moe/zzh1q1.png';
                const rawContent = cMeta.content ? String(cMeta.content).trim() : '';
                const snippet = rawContent.length > 140 ? rawContent.slice(0, 140) + '…' : rawContent;

                st.photoId = photoId;
                st.commentId = commentId;
                st.commentAuthor = authorName;
                st.commentSnippet = snippet;
                st.targetUrl = photoId ? buildUrl(`/photo/${photoId}`) : buildUrl(window.location.pathname || '/');

                if (titleEl) titleEl.innerHTML = '<i class="fa-solid fa-flag text-muted-foreground shrink-0"></i><span class="truncate">Báo cáo bình luận này</span>';
                if (subEl) subEl.textContent = 'Chọn lý do phù hợp để gửi nhanh tới quản trị viên';
                if (previewEl) {
                    previewEl.innerHTML = `
                        <img src="${app.utils.escapeAttr(avatarSrc)}" alt="Avatar" class="w-10 h-10 rounded-full object-cover border border-border shrink-0 bg-card">
                        <div class="min-w-0 flex-1">
                            <div class="text-xs font-bold text-foreground truncate">${app.utils.escapeHtml(authorName)}${photoId ? ` <span class="text-muted-foreground font-mono font-normal">· Ảnh #${app.utils.escapeHtml(photoId)}</span>` : ''}</div>
                            <div class="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 break-words">${app.utils.escapeHtml(snippet || '(Không có nội dung)')}</div>
                        </div>
                    `;
                    previewEl.classList.remove('hidden');
                }
                topics = [
                    { id: 'report_violation', icon: 'fa-triangle-exclamation', title: 'Bình luận vi phạm tiêu chuẩn', desc: 'Ngôn từ xúc phạm, spam, công kích hoặc trái quy định cộng đồng' },
                    { id: 'scam', icon: 'fa-shield-exclamation', title: 'Lừa đảo / Quấy rối / Hành vi xấu', desc: 'Link lừa đảo, giả mạo hoặc quấy rối thành viên khác' }
                ];
            } else {
                // Profile context
                const pathMatch = (window.location.pathname || '').match(/^\/user\/([^\/?#]+)/i);
                const rawTarget = pathMatch ? decodeURIComponent(pathMatch[1]) : (app.currentProfileId || app.username || '');
                const nameText = document.getElementById('acc-name')?.innerText?.trim() || rawTarget || 'Hồ sơ người dùng';
                const avatarSrc = document.getElementById('acc-avatar-img')?.src || 'https://files.catbox.moe/zzh1q1.png';
                st.targetUrl = rawTarget ? buildUrl(`/user/${encodeURIComponent(rawTarget)}`) : buildUrl('/profile');
                st.photoId = rawTarget ? `user:${rawTarget}` : null;
                st.profileLabel = nameText;

                if (titleEl) titleEl.innerHTML = '<i class="fa-solid fa-flag text-muted-foreground shrink-0"></i><span class="truncate">Báo cáo hồ sơ này</span>';
                if (subEl) subEl.textContent = 'Chọn lý do phù hợp để gửi nhanh tới quản trị viên';
                if (previewEl) {
                    previewEl.innerHTML = `
                        <img src="${app.utils.escapeHtml(avatarSrc)}" alt="Avatar" class="w-10 h-10 rounded-full object-cover border border-border shrink-0 bg-card">
                        <div class="min-w-0 flex-1">
                            <div class="text-xs font-bold text-foreground truncate">${app.utils.escapeHtml(nameText)}</div>
                            <div class="text-[11px] text-muted-foreground truncate">${app.utils.escapeHtml(st.targetUrl)}</div>
                        </div>
                    `;
                    previewEl.classList.remove('hidden');
                }
                topics = [
                    { id: 'report_violation', icon: 'fa-flag', title: 'Báo cáo hồ sơ / bình luận vi phạm', desc: 'Tên, ảnh đại diện, bình luận hoặc nội dung trái quy định' },
                    { id: 'scam', icon: 'fa-shield-exclamation', title: 'Báo cáo lừa đảo / Hành vi xấu', desc: 'Giả mạo, lừa đảo hoặc quấy rối thành viên khác' },
                    { id: 'copyright', icon: 'fa-copyright', title: 'Báo cáo vi phạm bản quyền ảnh', desc: 'Tài khoản này đăng tải trái phép tác phẩm của bạn' }
                ];
                if (app.user && (!pathMatch || app._isOwnProfile)) {
                    topics.push({ id: 'account', icon: 'fa-user-gear', title: 'Hỗ trợ / Kháng cáo tài khoản', desc: 'Vấn đề đăng nhập, khóa tài khoản hoặc thông tin cá nhân', auth: true });
                }
            }

            if (topicsEl) {
                const topicButtons = topics.map(t => `
                    <button type="button" onclick="app.contact.selectQuickTopic('${t.id}', '${app.utils.escapeJsAttr(t.title)}')" class="w-full text-left px-3.5 py-3 rounded-md bg-card border border-border hover:bg-accent transition-colors flex items-center gap-3 cursor-pointer">
                        <i class="fa-solid ${t.icon} text-sm text-muted-foreground w-4 text-center shrink-0"></i>
                        <div class="min-w-0 flex-1">
                            <div class="text-sm font-bold text-foreground truncate">${app.utils.escapeHtml(t.title)}</div>
                            <div class="text-xs text-muted-foreground truncate mt-0.5">${app.utils.escapeHtml(t.desc)}</div>
                        </div>
                    </button>
                `).join('');
                const otherOptionBtn = `
                    <button type="button" onclick="app.contact.openFullContactFromQuick()" class="w-full text-left px-3.5 py-3 rounded-md bg-card border border-border hover:bg-accent transition-colors flex items-center gap-3 cursor-pointer">
                        <i class="fa-solid fa-arrow-up-right-from-square text-sm text-muted-foreground w-4 text-center shrink-0"></i>
                        <div class="min-w-0 flex-1">
                            <div class="text-sm font-bold text-foreground truncate">Lựa chọn khác</div>
                            <div class="text-xs text-muted-foreground truncate mt-0.5">Mở trang Hỗ trợ đầy đủ với tất cả chủ đề</div>
                        </div>
                    </button>
                `;
                topicsEl.innerHTML = topicButtons + otherOptionBtn;
            }

            content.classList.remove('opacity-100', 'scale-100');
            content.classList.add('opacity-0', 'scale-95');
            modal.classList.remove('hidden');
            if (app.ui && app.ui.lockScroll) app.ui.lockScroll();
            void content.offsetWidth;
            setTimeout(() => {
                content.classList.remove('opacity-0', 'scale-95');
                content.classList.add('opacity-100', 'scale-100');
            }, 16);
        },
        closeQuickReport: () => {
            const modal = document.getElementById('quick-report-modal');
            const content = document.getElementById('quick-report-content');
            if (!modal || !content) return;
            content.classList.remove('opacity-100', 'scale-100');
            content.classList.add('opacity-0', 'scale-95');
            setTimeout(() => {
                modal.classList.add('hidden');
                if (app.ui && app.ui.unlockScroll) app.ui.unlockScroll();
            }, 180);
        },
        selectQuickTopic: (topicId, topicTitle) => {
            if (topicId === 'incorrect_info') {
                app.contact.closeQuickReport();
                const editBtn = document.getElementById('btn-toggle-edit');
                if (editBtn && !editBtn.disabled) {
                    editBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    setTimeout(() => editBtn.click(), 220);
                } else {
                    app.ui.showAlert("Bạn vui lòng gửi yêu cầu chỉnh sửa trực tiếp tại mục Sửa thông tin ảnh hoặc Cập nhật lịch sử trên trang này.");
                }
                return;
            }
            if ((topicId === 'appeal' || topicId === 'account' || topicId === 'bad_photo') && !app.user) {
                app.contact.closeQuickReport();
                return app.ui.showAlert("Chức năng này yêu cầu bạn phải đăng nhập vào hệ thống để xác thực.", () => {
                    app.utils.navigate('/auth');
                });
            }
            const st = app.contact._quickState;
            st.topic = topicId;
            document.getElementById('qr-step-topics')?.classList.add('hidden');
            const formEl = document.getElementById('qr-step-form');
            if (formEl) {
                formEl.classList.remove('hidden', 'fade-zoom-in');
                void formEl.offsetWidth;
                formEl.classList.add('fade-zoom-in');
            }
            const lbl = document.getElementById('qr-selected-topic-label');
            if (lbl) lbl.textContent = topicTitle;

            document.getElementById('qr-privacy-wrap')?.classList.toggle('hidden', topicId !== 'privacy');
            document.getElementById('qr-copyright-wrap')?.classList.toggle('hidden', topicId !== 'copyright');
            document.getElementById('qr-policy-wrap')?.classList.toggle('hidden', topicId !== 'policy_violation');
            document.getElementById('qr-desc-wrap')?.classList.toggle('hidden', topicId === 'privacy');

            if (topicId === 'privacy') app.contact.setQuickPrivacyAction('blur');
            if (topicId === 'copyright') app.contact.setQuickCopyrightType('internal');

            const emWrap = document.getElementById('qr-email-method-wrap');
            if (app.user && app.user.email) {
                emWrap?.classList.remove('hidden');
                app.contact.setQuickEmailMethod('account_email');
            } else {
                emWrap?.classList.add('hidden');
                app.contact.setQuickEmailMethod('custom_email');
            }
        },
        backQuickReport: () => {
            app.contact._quickState.topic = null;
            document.getElementById('qr-step-form')?.classList.add('hidden');
            const topicsEl = document.getElementById('qr-step-topics');
            if (topicsEl) {
                topicsEl.classList.remove('hidden', 'fade-zoom-in');
                void topicsEl.offsetWidth;
                topicsEl.classList.add('fade-zoom-in');
            }
        },
        setQuickPrivacyAction: (action) => {
            app.contact._quickState.privacyAction = action;
            document.querySelectorAll('#qr-privacy-wrap .qr-priv-btn').forEach(btn => {
                const act = btn.dataset.qrPrivacy === action;
                btn.className = act
                    ? 'qr-priv-btn w-full text-left py-2.5 px-3.5 rounded-md bg-black text-white text-xs font-bold transition-colors cursor-pointer'
                    : 'qr-priv-btn w-full text-left py-2.5 px-3.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold transition-colors cursor-pointer';
            });
        },
        setQuickCopyrightType: (cType) => {
            app.contact._quickState.copyrightType = cType;
            document.querySelectorAll('#qr-copyright-wrap .qr-copy-btn').forEach(btn => {
                const act = btn.dataset.qrCopytype === cType;
                btn.className = act
                    ? 'qr-copy-btn w-full text-left py-2.5 px-3.5 rounded-md bg-black text-white text-xs font-bold transition-colors cursor-pointer'
                    : 'qr-copy-btn w-full text-left py-2.5 px-3.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold transition-colors cursor-pointer';
            });
            document.getElementById('qr-copy-ext-wrap')?.classList.toggle('hidden', cType !== 'external');
            document.getElementById('qr-orig-work-wrap')?.classList.toggle('hidden', cType === 'external' && app.contact._quickState.context === 'photo');
        },
        setQuickEmailMethod: (method) => {
            app.contact._quickState.emailMethod = method;
            const emailEl = document.getElementById('qr-email');
            document.querySelectorAll('#qr-email-method-wrap .qr-em-btn').forEach(btn => {
                const act = btn.dataset.qrEm === method;
                btn.className = act
                    ? 'qr-em-btn flex-1 py-2 px-3 rounded-md bg-black text-white text-xs font-bold transition-colors cursor-pointer'
                    : 'qr-em-btn flex-1 py-2 px-3 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold transition-colors cursor-pointer';
            });
            if (!emailEl) return;
            if (method === 'account_email' && app.user && app.user.email) {
                emailEl.value = app.user.email;
                emailEl.readOnly = true;
            } else {
                emailEl.readOnly = false;
                if (emailEl.value === app.user?.email) emailEl.value = '';
            }
        },
        openFullContactFromQuick: () => {
            const st = app.contact._quickState;
            if (st && st.context === 'comment' && st.photoId) {
                app.contact._sourceContext = {
                    type: 'photo',
                    id: st.photoId,
                    url: st.targetUrl || '',
                    ts: Date.now()
                };
            }
            app.contact.closeQuickReport();
            app.views.loadContact();
        },
        submitQuickReport: async (e) => {
            e.preventDefault();
            const st = app.contact._quickState;
            const topic = st.topic;
            if (!topic) return;

            const desc = (document.getElementById('qr-description')?.value || '').trim();
            const email = (document.getElementById('qr-email')?.value || '').trim();
            const legalName = (document.getElementById('qr-legal-name')?.value || '').trim();
            const originalWork = (document.getElementById('qr-original-work')?.value || '').trim();
            const copyExtUrl = (document.getElementById('qr-copy-ext-url')?.value || '').trim();
            const policyContent = (document.getElementById('qr-policy-content')?.value || '').trim();
            const chk1 = document.getElementById('qr-declare-1');
            const chk2 = document.getElementById('qr-declare-2');
            const btn = document.getElementById('qr-submit-btn');

            if ((chk1 && !chk1.checked) || (chk2 && !chk2.checked)) {
                return app.ui.showAlert("Vui lòng xác nhận và đồng ý với cả 2 mục tuyên bố cam kết bắt buộc!");
            }
            const isExtCopy = topic === 'copyright' && st.copyrightType === 'external';
            if (topic === 'copyright') {
                if (!legalName) return app.ui.showAlert("Vui lòng nhập Họ và tên hợp pháp của bạn.");
                if (isExtCopy && !copyExtUrl) return app.ui.showAlert("Vui lòng nhập Link bài đăng / trang vi phạm bên ngoài.");
                if (!isExtCopy && !originalWork) return app.ui.showAlert("Vui lòng nhập Link tác phẩm gốc / minh chứng.");
            }
            if (topic === 'policy_violation' && !policyContent) {
                return app.ui.showAlert("Vui lòng nhập Link nội dung sử dụng sai mục đích.");
            }
            if (topic !== 'privacy' && desc.length < 10) {
                return app.ui.showAlert("Vui lòng mô tả chi tiết vấn đề (ít nhất 10 ký tự).");
            }
            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                return app.ui.showAlert("Vui lòng nhập địa chỉ email hợp lệ để nhận phản hồi.");
            }

            let captchaResponse;
            try {
                captchaResponse = await app.captcha.request();
            } catch (err) {
                if (err.message !== "CAPTCHA_CANCELLED") app.ui.showAlert("Lỗi xác thực Captcha.");
                return;
            }

            const origHTML = btn ? btn.innerHTML : '';
            if (btn) {
                btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang gửi...';
                btn.disabled = true;
            }

            let fullDesc = desc;
            if (st.context === 'comment') {
                const cHeader = `[Bình luận${st.commentId ? ` #${st.commentId}` : ''} của ${st.commentAuthor || 'Người dùng'}${st.photoId ? ` tại ảnh #${st.photoId}` : ''}${st.targetUrl ? ` (${st.targetUrl})` : ''}${st.commentSnippet ? `: "${st.commentSnippet}"` : ''}]`;
                fullDesc = `${cHeader}\n${desc}`;
            } else if (st.context === 'profile' && topic !== 'report_violation' && st.targetUrl) {
                fullDesc = `[Hồ sơ liên quan: ${st.profileLabel} (${st.targetUrl})]\n${desc}`;
            }

            const payload = {
                action: 'contact_submit',
                topic: topic,
                description: fullDesc,
                contactMethod: st.emailMethod || ((app.user && app.user.email === email) ? 'account_email' : 'custom_email'),
                contactInfo: email,
                captcha: captchaResponse,
                userId: app.user ? app.user.id : null,
                userName: app.username || 'Khách (Chưa đăng nhập)',
                photoId: (['copyright', 'appeal', 'report_violation', 'bad_photo', 'policy_violation', 'privacy'].includes(topic)) ? (!isExtCopy ? st.photoId : null) : null,
                externalLink: isExtCopy ? copyExtUrl : ((topic === 'report_violation' && !st.photoId) ? st.targetUrl : null),
                originalWork: topic === 'copyright' ? (isExtCopy && st.context === 'photo' ? st.targetUrl : originalWork) : null,
                legalName: topic === 'copyright' ? legalName : null,
                copyrightType: topic === 'copyright' ? (st.copyrightType || 'internal') : null,
                policyContent: topic === 'policy_violation' ? policyContent : null,
                privacyAction: topic === 'privacy' ? st.privacyAction : null
            };

            try {
                const reqOpts = {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                };
                if (app.user) {
                    const { data: { session } } = await window.sb.auth.getSession();
                    if (session) reqOpts.headers['Authorization'] = `Bearer ${session.access_token}`;
                }
                const res = await fetch('/api/discord', reqOpts);
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || "Gửi báo cáo thất bại.");

                const msgDetail = data.ticketId
                    ? `Yêu cầu (ID: ${data.ticketId}) đã được ghi nhận và gửi email xác nhận.`
                    : 'Ban Quản Trị đã ghi nhận báo cáo và sẽ sớm xử lý.';
                app.toast.show('success', 'Đã gửi báo cáo', msgDetail);
                app.contact.closeQuickReport();
            } catch (err) {
                app.ui.showAlert("Lỗi: " + err.message);
            } finally {
                if (btn) {
                    btn.innerHTML = origHTML;
                    btn.disabled = false;
                }
            }
        }
    },
    donate: {
        currentOrder: null,
        _pollTimer: null,
        selectedAmount: 20000,
        isGuest: true,

        init: async () => {
            if (app.donate._pollTimer) {
                clearInterval(app.donate._pollTimer);
                app.donate._pollTimer = null;
            }
            app.donate.currentOrder = null;

            const isUser = !!app.user;
            app.donate.isGuest = !isUser;

            const avatarEl = document.getElementById('donate-user-avatar');
            const iconEl = document.getElementById('donate-user-icon');
            const nameEl = document.getElementById('donate-user-name');
            const descEl = document.getElementById('donate-user-desc');

            if (isUser) {
                const displayName = app.username || app.user.email?.split('@')[0] || 'Thành viên VNBUSARCHIVE';
                if (nameEl) nameEl.innerText = displayName;
                if (descEl) descEl.innerText = 'Khoản ủng hộ sẽ được ghi nhận và lưu lại trong hồ sơ cá nhân của bạn.';

                let userAvatar = app.avatarUrl || null;
                if (!userAvatar) {
                    const navAvatar = document.getElementById('nav-user-avatar');
                    if (navAvatar && navAvatar.src && !navAvatar.classList.contains('hidden')) {
                        userAvatar = navAvatar.src;
                    }
                }
                if (!userAvatar && app.user) {
                    userAvatar = app.user.user_metadata?.avatar_url || app.user.user_metadata?.picture || null;
                }

                if (avatarEl && iconEl) {
                    const defaultAv = (typeof DEFAULT_AVATAR !== 'undefined') ? DEFAULT_AVATAR : '/media/default-avatar.png';
                    const finalAvatar = userAvatar
                        ? (userAvatar.startsWith('http') && !userAvatar.includes('/avatar.jpg') ? app.utils.getProxiedUrl(userAvatar.replace(/"/g, ''), 'avatar.jpg', 'avatar') : userAvatar)
                        : defaultAv;
                    avatarEl.src = finalAvatar;
                    avatarEl.onerror = () => { avatarEl.src = defaultAv; };
                    avatarEl.classList.remove('hidden');
                    avatarEl.style.setProperty('display', 'block', 'important');
                    iconEl.classList.add('hidden', '!hidden');
                    iconEl.style.setProperty('display', 'none', 'important');
                }
            } else {
                if (nameEl) nameEl.innerText = 'Ẩn danh (Khách vãng lai)';
                if (descEl) descEl.innerText = 'Bạn đang ủng hộ với tư cách ẩn danh. Đăng nhập nếu bạn muốn lưu vào hồ sơ cá nhân.';
                if (avatarEl && iconEl) {
                    avatarEl.classList.add('hidden');
                    avatarEl.style.setProperty('display', 'none', 'important');
                    iconEl.classList.remove('hidden', '!hidden');
                    iconEl.style.setProperty('display', 'inline-block', 'important');
                }
            }

            const searchParams = new URLSearchParams(window.location.search);
            const orderCodeParam = searchParams.get('orderCode');
            const otParam = searchParams.get('ot');
            const statusParam = searchParams.get('status');
            if (orderCodeParam && otParam) {
                try { sessionStorage.setItem('vnba_ot_' + orderCodeParam, otParam); } catch {}
            }

            if (orderCodeParam && statusParam !== 'cancelled') {
                app.loadingBar.start();
                try {
                    const chkHeaders = {};
                    if (window.sb && window.sb.auth) {
                        const { data: { session } } = await window.sb.auth.getSession();
                        if (session?.access_token) chkHeaders['Authorization'] = `Bearer ${session.access_token}`;
                    }
                    const savedOt = otParam || (() => { try { return sessionStorage.getItem('vnba_ot_' + orderCodeParam) || ''; } catch { return ''; } })();
                    if (savedOt) chkHeaders['x-order-token'] = savedOt;
                    const res = await fetch(`/api/donate/check?orderCode=${encodeURIComponent(orderCodeParam)}`, { headers: chkHeaders });
                    const checkData = await res.json();
                    if (checkData.success && checkData.status === 'PAID') {
                        app.loadingBar.finish();
                        app.donate.renderThankYou(checkData.orderCode, checkData.amount, !checkData.is_logged_in, checkData.is_anonymous);
                        return;
                    }
                } catch(e) {}
                app.loadingBar.finish();
            }

            app.donate.showStep('form');
            app.donate.selectPreset(20000);
            const msgInput = document.getElementById('donate-message');
            if (msgInput) msgInput.value = '';

            // Load 3 recent supporters under container on /support-us
            if (typeof app.donate.loadSupportUsSupporters === 'function') {
                app.donate.loadSupportUsSupporters();
            }
        },

        showStep: (step) => {
            const stepForm = document.getElementById('donate-step-form');
            const stepQr = document.getElementById('donate-step-qr');
            const stepThankYou = document.getElementById('donate-step-thankyou');
            const headerTitle = document.getElementById('donate-header-title');
            const recentSupportersSection = document.getElementById('donate-recent-supporters-section');

            if (stepForm) stepForm.classList.toggle('hidden', step !== 'form');
            if (stepQr) stepQr.classList.toggle('hidden', step !== 'qr');
            if (stepThankYou) stepThankYou.classList.toggle('hidden', step !== 'thankyou');
            if (headerTitle) headerTitle.classList.toggle('hidden', step === 'thankyou');
            if (recentSupportersSection) recentSupportersSection.classList.toggle('hidden', step !== 'form');
        },

        selectPreset: (val) => {
            app.donate.selectedAmount = val;
            const input = document.getElementById('donate-amount-input');
            if (input) {
                input.value = new Intl.NumberFormat('vi-VN').format(val);
            }
            document.querySelectorAll('.donate-preset-btn').forEach(btn => {
                const bVal = parseInt(btn.dataset.amount, 10);
                if (bVal === val) {
                    btn.className = 'donate-preset-btn px-4 py-2.5 text-xs sm:text-sm font-bold rounded-lg border border-black bg-black text-white transition';
                } else {
                    btn.className = 'donate-preset-btn px-4 py-2.5 text-xs sm:text-sm font-bold rounded-lg border border-border hover:border-ring bg-card text-foreground transition';
                }
            });
        },

        handleAmountInput: (e) => {
            let raw = e.target.value.replace(/[^0-9]/g, '');
            if (!raw) {
                e.target.value = '';
                app.donate.selectedAmount = 0;
                return;
            }
            const num = parseInt(raw, 10);
            app.donate.selectedAmount = num;
            e.target.value = new Intl.NumberFormat('vi-VN').format(num);

            document.querySelectorAll('.donate-preset-btn').forEach(btn => {
                const bVal = parseInt(btn.dataset.amount, 10);
                if (bVal === num) {
                    btn.className = 'donate-preset-btn px-4 py-2.5 text-xs sm:text-sm font-bold rounded-lg border border-black bg-black text-white transition';
                } else {
                    btn.className = 'donate-preset-btn px-4 py-2.5 text-xs sm:text-sm font-bold rounded-lg border border-border hover:border-ring bg-card text-foreground transition';
                }
            });
        },

        createPayment: () => {
            const amt = app.donate.selectedAmount;
            if (!amt || amt < 2000) {
                app.ui.showAlert("Số tiền ủng hộ tối thiểu là 2.000 VNĐ.");
                return;
            }
            if (amt > 100000000) {
                app.ui.showAlert("Số tiền ủng hộ vượt quá giới hạn cho phép.");
                return;
            }

            app.ui.showAlert(
                "Trước khi ủng hộ thì tại sao bạn không nghĩ lại và dành số tiền này cho những mảnh đời / quỹ từ thiện cần hơn chúng mình nhỉ ❤️ Hãy suy nghĩ kĩ nhé!",
                () => { app.donate.proceedCreatePayment(amt); },
                () => {},
                { title: "Khoan đã nhé!", btnOkText: "Vẫn muốn ủng hộ", btnCancelText: "Ý kiến hay" }
            );
        },

        proceedCreatePayment: async (amt) => {

            const msgInput = document.getElementById('donate-message');
            const message = msgInput ? msgInput.value.trim() : '';

            const btn = document.getElementById('btn-donate-submit');
            const origHTML = btn ? btn.innerHTML : 'Ủng hộ ngay';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<span class="tracker-dots tracker-dots-sm mr-2" aria-hidden="true"><span></span><span></span><span></span></span> Đang tạo mã...';
            }

            try {
                const headers = { 'Content-Type': 'application/json' };
                if (app.user) {
                    const { data: { session } } = await window.sb.auth.getSession();
                    if (session?.access_token) {
                        headers['Authorization'] = `Bearer ${session.access_token}`;
                    }
                }

                const res = await fetch('/api/donate/create', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({ amount: amt, message })
                });

                const data = await res.json();
                if (!res.ok || !data.success) {
                    throw new Error(data.error || 'Không thể tạo mã thanh toán.');
                }

                if (data.orderCode && data.orderToken) {
                    try { sessionStorage.setItem('vnba_ot_' + data.orderCode, data.orderToken); } catch {}
                }
                app.donate.currentOrder = data;
                app.donate.renderQrStep(data);

            } catch (err) {
                app.ui.showAlert("Không thể khởi tạo mã thanh toán: " + app.utils.escapeHtml(err?.message || ''));
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = 'Ủng hộ ngay';
                }
            }
        },

        renderQrStep: (data) => {
            app.donate.showStep('qr');

            const qrContainer = document.getElementById('donate-qr-box');
            if (qrContainer) {
                qrContainer.innerHTML = '';
                if (data.qrCode) {
                    new QRCode(qrContainer, {
                        text: data.qrCode,
                        width: 210,
                        height: 210,
                        colorDark: '#000000',
                        colorLight: '#ffffff',
                        correctLevel: QRCode.CorrectLevel.M
                    });
                } else if (data.checkoutUrl) {
                    qrContainer.innerHTML = `<div class="p-4 text-center text-xs text-muted-foreground">Mã QR tạm thời chưa tải được, bạn vui lòng thử lại sau.</div>`;
                }
            }

            const amtText = new Intl.NumberFormat('vi-VN').format(data.amount) + ' đ';
            const displayAmtEl = document.getElementById('donate-qr-amount');
            if (displayAmtEl) displayAmtEl.innerText = amtText;

            const orderCodeEl = document.getElementById('donate-qr-ordercode');
            if (orderCodeEl) orderCodeEl.innerText = `#${data.orderCode}`;

            const descEl = document.getElementById('donate-qr-desc');
            if (descEl) descEl.innerText = data.description || `VNBA ${data.orderCode}`;

            const accNumEl = document.getElementById('donate-qr-accnum');
            if (accNumEl) accNumEl.innerText = data.accountNumber || '---';

            const accNameEl = document.getElementById('donate-qr-accname');
            if (accNameEl) accNameEl.innerText = data.accountName || '---';

            if (app.donate._pollTimer) clearInterval(app.donate._pollTimer);
            let pollTicks = 0;
            app.donate._pollTimer = setInterval(async () => {
                pollTicks++;
                if (pollTicks > 360 || window.location.pathname !== '/support-us') {
                    clearInterval(app.donate._pollTimer);
                    app.donate._pollTimer = null;
                    return;
                }
                try {
                    const chkHeaders = {};
                    if (window.sb && window.sb.auth) {
                        const { data: { session } } = await window.sb.auth.getSession();
                        if (session?.access_token) chkHeaders['Authorization'] = `Bearer ${session.access_token}`;
                    }
                    const ot = data.orderToken || (() => { try { return sessionStorage.getItem('vnba_ot_' + data.orderCode) || ''; } catch { return ''; } })();
                    if (ot) chkHeaders['x-order-token'] = ot;
                    const res = await fetch(`/api/donate/check?orderCode=${encodeURIComponent(data.orderCode)}`, { headers: chkHeaders });
                    const chk = await res.json();
                    if (chk.success && chk.status === 'PAID') {
                        clearInterval(app.donate._pollTimer);
                        app.donate._pollTimer = null;
                        app.donate.renderThankYou(data.orderCode, data.amount, !chk.is_logged_in, chk.is_anonymous);
                    } else if (chk.status === 'CANCELLED' || chk.status === 'EXPIRED') {
                        clearInterval(app.donate._pollTimer);
                        app.donate._pollTimer = null;
                        app.ui.showAlert('Đơn ủng hộ đã hết hiệu lực hoặc bị hủy.', () => {
                            app.donate.showStep('form');
                            if (app.user && typeof app.donate.fetchProfileDonations === 'function') {
                                app.donate.fetchProfileDonations();
                            }
                        });
                    }
                } catch (e) {}
            }, 2500);
        },

        renderThankYou: (orderCode, amount, isGuest, isAnonymousDefault) => {
            if (app.donate._pollTimer) {
                clearInterval(app.donate._pollTimer);
                app.donate._pollTimer = null;
            }
            app.donate.showStep('thankyou');

            const amtEl = document.getElementById('donate-thankyou-amount');
            if (amtEl) amtEl.innerText = new Intl.NumberFormat('vi-VN').format(amount) + ' VNĐ';

            const codeEl = document.getElementById('donate-thankyou-code');
            if (codeEl) codeEl.innerText = `#VNBA-${orderCode}`;

            const toggle = document.getElementById('donate-anonymous-toggle');
            const hintEl = document.getElementById('donate-anonymous-hint');

            if (isGuest) {
                if (toggle) {
                    toggle.checked = true;
                    toggle.disabled = true;
                }
                if (hintEl) {
                    hintEl.innerText = 'Khách vãng lai mặc định được ẩn danh để bảo đảm quyền riêng tư.';
                }
            } else {
                if (toggle) {
                    toggle.checked = !!isAnonymousDefault;
                    toggle.disabled = false;
                    toggle.onchange = async () => {
                        try {
                            const headers = { 'Content-Type': 'application/json' };
                            if (window.sb && window.sb.auth) {
                                const { data: { session } } = await window.sb.auth.getSession();
                                if (session?.access_token) {
                                    headers['Authorization'] = `Bearer ${session.access_token}`;
                                }
                            }
                            const ot = (() => { try { return sessionStorage.getItem('vnba_ot_' + orderCode) || ''; } catch { return ''; } })();
                            await fetch('/api/donate/toggle-anonymous', {
                                method: 'POST',
                                headers,
                                body: JSON.stringify({
                                    orderCode: Number(orderCode),
                                    orderToken: ot || undefined,
                                    is_anonymous: toggle.checked
                                })
                            });
                            if (typeof app.donate.loadHomeSupporters === 'function') {
                                app.donate.loadHomeSupporters(true);
                            }
                        } catch(e) {}
                    };
                }
                if (hintEl) {
                    hintEl.innerText = 'Bật nếu bạn muốn giấu tên trên danh sách cảm ơn ở trang chủ.';
                }
            }
        },

        finish: async () => {
            if (app.donate._pollTimer) {
                clearInterval(app.donate._pollTimer);
                app.donate._pollTimer = null;
            }
            app.donate.currentOrder = null;

            if (typeof app.donate.loadHomeSupporters === 'function') {
                app.donate.loadHomeSupporters(true);
            }

            app.utils.navigate('/');
            if (app.toast && app.toast.show) {
                app.toast.show('success', 'Đóng góp thành công', 'Cảm ơn bạn rất nhiều vì đã đồng hành và ủng hộ VNBUSARCHIVE!');
            }
        },

        copyText: (elementId, label) => {
            const el = document.getElementById(elementId);
            if (!el) return;
            const val = el.innerText.trim();
            if (!val || val === '---') return;
            navigator.clipboard.writeText(val).then(() => {
                if (app.toast && app.toast.show) {
                    app.toast.show('success', 'Đã sao chép', `Đã sao chép ${label} vào bộ nhớ tạm.`);
                }
            }).catch(() => {});
        },

        downloadQr: () => {
            const container = document.getElementById('donate-qr-box');
            if (!container) return;

            const canvas = container.querySelector('canvas');
            const img = container.querySelector('img');
            let dataUrl = null;

            if (canvas) {
                dataUrl = canvas.toDataURL('image/png');
            } else if (img && img.src) {
                dataUrl = img.src;
            }

            if (!dataUrl) {
                app.ui.showAlert('Không tìm thấy hình ảnh mã QR để tải về.');
                return;
            }

            const orderCode = app.donate.currentOrder?.orderCode || 'donate';
            const a = document.createElement('a');
            a.href = dataUrl;
            a.download = `VNBA-QR-${orderCode}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        },

        cancelPayment: async () => {
            if (app.donate._pollTimer) {
                clearInterval(app.donate._pollTimer);
                app.donate._pollTimer = null;
            }
            const order = app.donate.currentOrder;
            app.donate.currentOrder = null;
            app.donate.showStep('form');

            if (order && order.orderCode) {
                try {
                    const cHeaders = { 'Content-Type': 'application/json' };
                    if (window.sb && window.sb.auth) {
                        const { data: { session } } = await window.sb.auth.getSession();
                        if (session?.access_token) cHeaders['Authorization'] = `Bearer ${session.access_token}`;
                    }
                    const ot = order.orderToken || (() => { try { return sessionStorage.getItem('vnba_ot_' + order.orderCode) || ''; } catch { return ''; } })();
                    const res = await fetch('/api/donate/cancel', {
                        method: 'POST',
                        headers: cHeaders,
                        body: JSON.stringify({ orderCode: order.orderCode, orderToken: ot || undefined })
                    });
                    const resJson = await res.json().catch(() => ({}));
                    if (resJson && resJson.paid) {
                        app.ui.showAlert('Ngân hàng đã ghi nhận khoản chuyển thành công của bạn!', () => {
                            app.donate.renderThankYou(order.orderCode, order.amount, app.donate.isGuest, false);
                        });
                        return;
                    }
                    if (app.user && typeof app.donate.fetchProfileDonations === 'function') {
                        app.donate.fetchProfileDonations();
                    }
                } catch (e) {
                    console.error('Error cancelling payment:', e);
                }
            }
        },

        resumePayment: async (orderCode) => {
            app.utils.navigate('/support-us');
            app.loadingBar.start();
            try {
                const rHeaders = {};
                if (window.sb && window.sb.auth) {
                    const { data: { session } } = await window.sb.auth.getSession();
                    if (session?.access_token) rHeaders['Authorization'] = `Bearer ${session.access_token}`;
                }
                const savedOt = (() => { try { return sessionStorage.getItem('vnba_ot_' + orderCode) || ''; } catch { return ''; } })();
                if (savedOt) rHeaders['x-order-token'] = savedOt;
                const res = await fetch(`/api/donate/check?orderCode=${encodeURIComponent(orderCode)}`, { headers: rHeaders });
                const checkData = await res.json();
                app.loadingBar.finish();

                if (!checkData || !checkData.success) {
                    app.ui.showAlert(checkData?.error || 'Đơn ủng hộ đã hết hạn hoặc không khả dụng.', () => {
                        app.donate.showStep('form');
                        if (app.user && typeof app.donate.fetchProfileDonations === 'function') {
                            app.donate.fetchProfileDonations();
                        }
                    });
                    return;
                }

                if (checkData.status === 'PAID') {
                    app.donate.renderThankYou(checkData.orderCode, checkData.amount, !checkData.is_logged_in, checkData.is_anonymous);
                    return;
                }

                if (checkData.status === 'CANCELLED' || checkData.status === 'EXPIRED') {
                    app.ui.showAlert('Đơn ủng hộ đã hết hiệu lực hoặc bị hủy.', () => {
                        app.donate.showStep('form');
                        if (app.user && typeof app.donate.fetchProfileDonations === 'function') {
                            app.donate.fetchProfileDonations();
                        }
                    });
                    return;
                }

                if (!checkData.qrCode) {
                    app.ui.showAlert('Đơn ủng hộ không còn mã QR khả dụng. Vui lòng tạo đơn mới.', () => {
                        app.donate.showStep('form');
                        if (app.user && typeof app.donate.fetchProfileDonations === 'function') {
                            app.donate.fetchProfileDonations();
                        }
                    });
                    return;
                }

                app.donate.currentOrder = checkData;
                app.donate.renderQrStep(checkData);

            } catch (err) {
                app.loadingBar.finish();
                console.error('Error resuming donation:', err);
                app.ui.showAlert('Không thể mở lại đơn ủng hộ: ' + err.message);
            }
        },

        _homeSupportersCache: [],

        showHomeSupporterModal: (index) => {
            const item = app.donate._homeSupportersCache?.[index];
            if (!item) return;

            const isAnon = !!item.is_anonymous;
            const amtStr = new Intl.NumberFormat('vi-VN').format(item.amount) + ' VNĐ';
            const dateStr = item.created_at ? new Date(item.created_at).toLocaleDateString('vi-VN') : '---';
            const safeMsg = item.message ? app.utils.escapeHtml(item.message) : '';
            const safeName = app.utils.escapeHtml(item.donor_name);
            const defaultAv = (typeof DEFAULT_AVATAR !== 'undefined') ? DEFAULT_AVATAR : '/media/default-avatar.png';
            const photoCountText = (!isAnon && typeof item.photo_count === 'number')
                ? `${new Intl.NumberFormat('vi-VN').format(item.photo_count)} ảnh đã đăng`
                : 'Thành viên VNBUSARCHIVE';

            let accountBoxHtml = '';
            if (!isAnon && item.username) {
                const rawAv = item.avatar_url;
                const finalAv = rawAv 
                    ? (rawAv.startsWith('http') && !rawAv.includes('/avatar.jpg') ? app.utils.getProxiedUrl(rawAv.replace(/"/g, ''), 'avatar.jpg', 'avatar') : rawAv)
                    : defaultAv;

                accountBoxHtml = `
                    <div onclick="app.ui.closeAlert(); app.utils.navigate('/user/${encodeURIComponent(item.username)}')" class="supporter-modal-user-box cursor-pointer flex items-center gap-3 p-3 bg-card hover:bg-accent rounded-xl border border-border hover:border-ring transition-colors text-left" title="Xem trang cá nhân của ${safeName}">
                        <div class="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0 border border-border overflow-hidden">
                            <img src="${finalAv}" alt="${safeName}" onerror="this.src='${defaultAv}'" class="w-full h-full object-cover">
                        </div>
                        <div class="min-w-0 flex-1">
                            <div class="font-bold text-sm text-foreground truncate">${safeName}</div>
                            <p class="text-[11px] text-muted-foreground truncate mt-0.5">${photoCountText}</p>
                        </div>
                    </div>
                `;
            } else {
                accountBoxHtml = `
                    <div class="flex items-center gap-3 p-3 bg-card rounded-xl border border-border text-left">
                        <div class="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0 border border-border">
                            <i class="fa-solid fa-user text-foreground text-sm"></i>
                        </div>
                        <div class="min-w-0 flex-1">
                            <span class="font-bold text-sm text-foreground truncate block">Nhà hảo tâm ẩn danh</span>
                            <p class="text-[11px] text-muted-foreground truncate mt-0.5">Khoản đóng góp ẩn danh</p>
                        </div>
                    </div>
                `;
            }

            const contentHtml = `
                <div class="text-left text-xs space-y-3 py-1">
                    <!-- Ô 1: Tài khoản người ủng hộ -->
                    ${accountBoxHtml}

                    <!-- Ô 2: Số tiền ủng hộ -->
                    <div class="p-3 bg-card rounded-xl border border-border text-center">
                        <span class="text-[11px] font-bold text-muted-foreground block mb-1">Số tiền ủng hộ</span>
                        <div class="text-2xl font-bold text-foreground">+${amtStr}</div>
                        <div class="text-[11px] text-muted-foreground mt-1">${dateStr}</div>
                    </div>

                    <!-- Ô 3: Lời nhắn -->
                    <div class="text-left">
                        <span class="text-[11px] font-bold text-muted-foreground block mb-1.5">Lời nhắn gửi</span>
                        <div class="p-3 bg-card rounded-xl border border-border text-foreground text-xs leading-relaxed">
                            "${safeMsg || 'Đồng hành và tiếp sức duy trì dự án lưu trữ hình ảnh xe buýt Việt Nam hoàn toàn miễn phí.'}"
                        </div>
                    </div>
                </div>
            `;

            app.ui.showAlert(contentHtml, () => {}, null, {
                title: 'Nhà hảo tâm đồng hành',
                iconHtml: '<i class="fa-solid fa-heart text-xl text-foreground"></i>',
                btnOkText: 'Đóng'
            });
        },

        _lastHomeSupportersLoadTime: 0,
        _homeDisplayCount: 3,
        _supportUsDisplayCount: 3,

        loadHomeSupporters: async (forceRefresh = false) => {
            const container = document.getElementById('home-supporters-list');
            const supportUsContainer = document.getElementById('donate-recent-supporters-list');
            if (!container && !supportUsContainer) return;

            const now = Date.now();
            // Client cache: reuse existing top supporters if fetched within last 60s unless forced
            if (!forceRefresh && app.donate._homeSupportersCache?.length > 0 && (now - (app.donate._lastHomeSupportersLoadTime || 0) < 60000)) {
                if (container && container.children.length === 0) {
                    app.donate._renderHomeSupporters();
                }
                if (supportUsContainer && supportUsContainer.children.length === 0) {
                    app.donate._renderSupportUsSupporters();
                }
                return;
            }

            try {
                const url = forceRefresh ? `/api/donate/supporters?force=1` : '/api/donate/supporters';
                const sHeaders = {};
                if (forceRefresh && window.sb && window.sb.auth) {
                    const { data: { session } } = await window.sb.auth.getSession();
                    if (session?.access_token) sHeaders['Authorization'] = `Bearer ${session.access_token}`;
                }
                const res = await fetch(url, { headers: sHeaders });
                const resData = await res.json();
                const list = (resData && resData.success && Array.isArray(resData.data)) ? resData.data : [];

                app.donate._homeSupportersCache = list;
                app.donate._lastHomeSupportersLoadTime = now;
                app.donate._renderHomeSupporters();
                app.donate._renderSupportUsSupporters();
            } catch (e) {
                console.error('Error loading supporters:', e);
            }
        },

        loadSupportUsSupporters: async (forceRefresh = false) => {
            const container = document.getElementById('donate-recent-supporters-list');
            if (!container) return;

            const now = Date.now();
            if (!forceRefresh && app.donate._homeSupportersCache?.length > 0 && (now - (app.donate._lastHomeSupportersLoadTime || 0) < 60000)) {
                app.donate._renderSupportUsSupporters();
                return;
            }

            try {
                const url = forceRefresh ? `/api/donate/supporters?force=1` : '/api/donate/supporters';
                const sHeaders = {};
                if (forceRefresh && window.sb && window.sb.auth) {
                    const { data: { session } } = await window.sb.auth.getSession();
                    if (session?.access_token) sHeaders['Authorization'] = `Bearer ${session.access_token}`;
                }
                const res = await fetch(url, { headers: sHeaders });
                const resData = await res.json();
                const list = (resData && resData.success && Array.isArray(resData.data)) ? resData.data : [];

                app.donate._homeSupportersCache = list;
                app.donate._lastHomeSupportersLoadTime = now;
                app.donate._renderSupportUsSupporters();
                app.donate._renderHomeSupporters();
            } catch (e) {
                console.error('Error loading supporters on support-us:', e);
            }
        },

        loadMoreSupporters: async (target = 'home') => {
            const btnId = target === 'home' ? 'btn-home-supporters-more' : 'btn-donate-supporters-more';
            const btn = document.getElementById(btnId);
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải...';
            }

            // Brief interaction feedback like home feed load more
            await new Promise(r => setTimeout(r, 200));

            if (target === 'home') {
                app.donate._homeDisplayCount = (app.donate._homeDisplayCount || 3) + 3;
                app.donate._renderHomeSupporters();
            } else {
                app.donate._supportUsDisplayCount = (app.donate._supportUsDisplayCount || 3) + 3;
                app.donate._renderSupportUsSupporters();
            }
        },

        _renderHomeSupporters: () => {
            const container = document.getElementById('home-supporters-list');
            if (!container) return;
            const all = app.donate._homeSupportersCache || [];
            const displayCount = app.donate._homeDisplayCount || 3;
            container.innerHTML = app.donate._generateSupportersCardsHtml(all, displayCount, true, 'home');
        },

        _renderSupportUsSupporters: () => {
            const container = document.getElementById('donate-recent-supporters-list');
            if (!container) return;
            const all = app.donate._homeSupportersCache || [];
            const displayCount = app.donate._supportUsDisplayCount || 3;
            container.innerHTML = app.donate._generateSupportersCardsHtml(all, displayCount, false, 'support-us');
        },

        _generateSupportersCardsHtml: (allList, displayCount = 3, includeActionCard = true, targetType = 'home') => {
            const cards = [];
            const list = allList || [];
            const countToRender = list.length === 0 ? 3 : Math.min(displayCount, list.length);

            for (let i = 0; i < countToRender; i++) {
                const item = list[i];
                if (item) {
                    const amtStr = new Intl.NumberFormat('vi-VN').format(item.amount) + 'đ';
                    const safeName = app.utils.escapeHtml(item.donor_name);
                    const dateStr = item.created_at ? new Date(item.created_at).toLocaleDateString('vi-VN') : '';
                    const defaultAv = (typeof DEFAULT_AVATAR !== 'undefined') ? DEFAULT_AVATAR : '/media/default-avatar.png';

                    let iconOrAvatarHtml = '';
                    const clickAttr = `onclick="app.donate.showHomeSupporterModal(${i})"`;
                    const cursorClass = 'cursor-pointer hover:border-ring';

                    if (!item.is_anonymous && item.username) {
                        const rawAv = item.avatar_url;
                        const finalAv = rawAv 
                            ? (rawAv.startsWith('http') && !rawAv.includes('/avatar.jpg') ? app.utils.getProxiedUrl(rawAv.replace(/"/g, ''), 'avatar.jpg', 'avatar') : rawAv)
                            : defaultAv;
                        iconOrAvatarHtml = `
                            <div class="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0 border border-border mr-3 overflow-hidden">
                                <img src="${finalAv}" alt="${safeName}" onerror="this.src='${defaultAv}'" class="w-full h-full object-cover">
                            </div>
                        `;
                    } else {
                        iconOrAvatarHtml = `
                            <div class="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0 border border-border mr-3">
                                <i class="fa-solid fa-user text-foreground text-xs"></i>
                            </div>
                        `;
                    }

                    const tooltipAttr = item.message ? `title="${app.utils.escapeHtml(item.message)}"` : '';
                    const subMsg = item.message ? app.utils.escapeHtml(item.message) : '';

                    cards.push(`
                        <div class="${cursorClass} transition-colors duration-150 relative flex flex-row items-center p-3 text-left bg-card rounded-xl border border-border shadow-sm hover:border-ring" ${clickAttr} ${tooltipAttr}>
                            ${iconOrAvatarHtml}
                            <div class="flex-1 min-w-0 flex flex-col justify-center">
                                <div class="flex items-center justify-between gap-2">
                                    <span class="truncate font-semibold text-foreground text-sm leading-tight">${safeName}</span>
                                    <span class="text-xs font-semibold text-foreground shrink-0 tabular-nums">+${amtStr}</span>
                                </div>
                                <div class="flex items-center justify-between gap-2 mt-0.5">
                                    <span class="block text-muted-foreground text-xs truncate">${subMsg || 'Đồng hành cùng dự án'}</span>
                                    <span class="text-[11px] text-muted-foreground shrink-0 tabular-nums">${dateStr}</span>
                                </div>
                            </div>
                        </div>
                    `);
                } else {
                    cards.push(`
                        <div class="transition-colors duration-300 relative flex flex-row items-center p-3 text-left bg-card rounded-xl border border-border shadow-sm opacity-60">
                            <div class="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0 border border-border mr-3">
                                <i class="fa-solid fa-heart text-foreground text-xs"></i>
                            </div>
                            <div class="flex-1 min-w-0 flex flex-col justify-center">
                                <div class="flex items-center justify-between gap-2">
                                    <span class="truncate font-bold text-muted-foreground text-sm leading-tight">Vị trí chờ bạn</span>
                                    <span class="text-xs text-muted-foreground shrink-0">---</span>
                                </div>
                                <span class="block text-muted-foreground text-xs tracking-wide w-full truncate mt-0.5">Chưa có người ủng hộ</span>
                            </div>
                        </div>
                    `);
                }
            }

            // Inline "Xem thêm" button below the loaded supporters if more exist
            if (list.length > countToRender) {
                const btnId = targetType === 'home' ? 'btn-home-supporters-more' : 'btn-donate-supporters-more';
                cards.push(`
                    <button type="button" id="${btnId}" onclick="app.donate.loadMoreSupporters('${targetType}')" class="w-full py-2 px-4 text-xs font-medium bg-card border border-border text-foreground hover:bg-accent rounded-md shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer">
                        <span>Xem thêm</span>
                        <i class="fa-solid fa-chevron-down text-[10px] text-muted-foreground"></i>
                    </button>
                `);
            }

            if (includeActionCard) {
                cards.push(`
                    <div id="home-supporters-action-card" onclick="app.utils.navigate('/support-us')" class="cursor-pointer transition-colors duration-150 relative flex flex-row items-center p-3 text-left bg-black text-white rounded-xl border border-black shadow-sm group">
                        <div class="supporter-action-icon w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center shrink-0 border border-white/20 transition-colors mr-3">
                            <i class="fa-solid fa-heart text-white text-xs"></i>
                        </div>
                        <div class="flex-1 min-w-0 flex flex-col justify-center">
                            <span class="truncate font-semibold text-white text-sm leading-tight">Tôi cũng muốn ủng hộ</span>
                            <span class="block text-white/85 text-xs w-full truncate mt-0.5">Tiếp sức duy trì dự án</span>
                        </div>
                    </div>
                `);
            }

            return cards.join('');
        },

        _profileCache: {},
        _profileAllList: [],
        currentProfileFilter: 'all',

        filterProfileDonations: (status) => {
            app.donate.currentProfileFilter = status || 'all';
            ['all', 'approved', 'pending', 'denied'].forEach(st => {
                const btn = document.getElementById(`btn-don-filter-${st}`);
                if (!btn) return;
                if (st === app.donate.currentProfileFilter) {
                    btn.className = "px-3 py-1.5 bg-black text-white text-xs font-bold rounded shadow-sm transition whitespace-nowrap border border-black";
                } else {
                    btn.className = "px-3 py-1.5 bg-card text-foreground text-xs font-bold rounded hover:bg-accent transition whitespace-nowrap border border-border";
                }
            });
            app.donate.renderProfileDonations();
        },

        renderProfileDonations: () => {
            const section = document.getElementById('my-donations-section');
            const grid = document.getElementById('my-donations-grid');
            if (!grid) return;

            const allList = app.donate._profileAllList || [];
            if (!allList.length) {
                if (section) section.classList.add('hidden');
                grid.innerHTML = '';
                return;
            }
            if (section) section.classList.remove('hidden');

            const activeFilter = app.donate.currentProfileFilter || 'all';

            const filtered = allList.filter(item => {
                const isPending = item.status === 'PENDING';
                const isFailed = item.status === 'CANCELLED' || item.status === 'FAILED' || item.status === 'EXPIRED';
                if (activeFilter === 'pending') return isPending;
                if (activeFilter === 'denied') return isFailed;
                if (activeFilter === 'approved') return !isPending && !isFailed;
                return true;
            });

            if (!filtered.length) {
                grid.innerHTML = '<p class="text-xs text-muted-foreground col-span-full text-center py-4">Không có lượt ủng hộ nào trong mục này.</p>';
                return;
            }

            const cardStyleClasses = "cursor-pointer transition-colors relative flex flex-row items-center p-3 text-left bg-card rounded-xl border border-border shadow-sm hover:border-ring hover:bg-accent/50";

            grid.innerHTML = filtered.map(item => {
                app.donate._profileCache[item.order_code] = item;
                const amtStr = new Intl.NumberFormat('vi-VN').format(item.amount) + ' đ';
                const dateStr = item.created_at ? new Date(item.created_at).toLocaleDateString('vi-VN') : '';
                const isPending = item.status === 'PENDING';
                const isFailed = item.status === 'CANCELLED' || item.status === 'FAILED' || item.status === 'EXPIRED';
                let statusBadgeHtml = '';
                if (isPending) {
                    statusBadgeHtml = '<span class="tracker-step-icon tracker-step-yellow status-badge-sm w-7 h-7 flex items-center justify-center shrink-0 mr-3"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span></span>';
                } else if (isFailed) {
                    statusBadgeHtml = '<span class="tracker-step-icon tracker-step-red status-badge-sm w-7 h-7 flex items-center justify-center shrink-0 mr-3"><i class="fa-solid fa-xmark text-[11px] leading-none"></i></span>';
                } else {
                    statusBadgeHtml = '<span class="tracker-step-icon tracker-step-green status-badge-sm w-7 h-7 flex items-center justify-center shrink-0 mr-3"><i class="fa-solid fa-check text-[11px] leading-none"></i></span>';
                }
                const statusText = isPending ? 'Chờ thanh toán' : (dateStr || 'Đã ghi nhận');
                const clickHandler = isPending 
                    ? `app.donate.resumePayment(${item.order_code})` 
                    : `app.donate.showDetailAlert('${item.order_code}')`;

                return `
                    <div class="${cardStyleClasses}" onclick="${clickHandler}">
                        ${statusBadgeHtml}
                        <div class="flex-1 min-w-0 flex flex-col justify-center">
                            <span class="truncate font-bold text-foreground text-sm leading-tight mb-0.5">+${amtStr}</span>
                            <span class="block text-muted-foreground text-xs tracking-wide w-full truncate">#${item.order_code} · ${statusText}</span>
                        </div>
                    </div>
                `;
            }).join('');
        },

        fetchProfileDonations: async () => {
            const section = document.getElementById('my-donations-section');
            const grid = document.getElementById('my-donations-grid');
            if (!grid || !app.user) {
                if (section) section.classList.add('hidden');
                return;
            }

            try {
                const { data: { session } } = await window.sb.auth.getSession();
                const res = await fetch('/api/donate/history', {
                    headers: { 'Authorization': `Bearer ${session?.access_token || ''}` }
                });
                const resData = await res.json();
                const list = (resData && resData.success && Array.isArray(resData.data)) ? resData.data : [];

                app.donate._profileAllList = list;
                app.donate._profileCache = {};
                list.forEach(item => { app.donate._profileCache[item.order_code] = item; });
                app.donate.renderProfileDonations();

            } catch (err) {
                console.error('Error fetching profile donations:', err);
                if (section) section.classList.add('hidden');
            }
        },

        _activeDetailOrderCode: null,
        _activeDetailInitialAnon: false,
        _activeDetailCurrentAnon: false,
        _detailHasChanged: false,
        _modalAnimTimeout: null,

        onMainBtnClick: () => {
            if (app.donate._detailHasChanged) {
                app.donate.saveDetailChanges();
            } else {
                app.ui.closeAlert();
            }
        },

        showDetailAlert: (orderCode) => {
            const item = app.donate._profileCache?.[orderCode];
            if (!item) return;

            const isAnon = Boolean(item.is_anonymous === true || item.is_anonymous === 'true' || item.is_anonymous === 1 || item.is_anonymous === '1');
            app.donate._activeDetailOrderCode = orderCode;
            app.donate._activeDetailInitialAnon = isAnon;
            app.donate._activeDetailCurrentAnon = isAnon;
            app.donate._detailHasChanged = false;

            const amtStr = new Intl.NumberFormat('vi-VN').format(item.amount) + ' VNĐ';
            const dateStr = item.created_at ? new Date(item.created_at).toLocaleString('vi-VN') : '---';
            const safeMsg = item.message ? app.utils.escapeHtml(item.message) : '';
            const isFailed = item.status === 'CANCELLED' || item.status === 'FAILED' || item.status === 'EXPIRED';
            const isPending = item.status === 'PENDING';
            const statusBadgeHtml = isFailed
                ? '<span class="text-red-500 font-bold bg-red-50 border border-red-200 px-2 py-0.5 rounded text-xs">Đã hủy / Thất bại</span>'
                : (isPending
                    ? '<span class="text-orange-500 font-bold bg-orange-50 border border-orange-200 px-2 py-0.5 rounded text-xs">Chờ thanh toán</span>'
                    : '<span class="text-green-600 font-bold bg-green-50 border border-green-200 px-2 py-0.5 rounded text-xs">Đã ghi nhận</span>');

            const contentHtml = `
                <div class="text-left text-xs space-y-3 py-1">
                    <table class="data-table w-full text-left">
                        <tr>
                            <td class="label" style="width: 38%; vertical-align: top;">Trạng thái</td>
                            <td class="value" style="vertical-align: top; font-size: 12.5px;">${statusBadgeHtml}</td>
                        </tr>
                        <tr>
                            <td class="label" style="width: 38%; vertical-align: top;">Mã ủng hộ</td>
                            <td class="value" style="vertical-align: top; font-size: 12.5px;"><span class="font-bold text-foreground font-mono">#${app.utils.escapeHtml(String(item.order_code))}</span></td>
                        </tr>
                        <tr>
                            <td class="label" style="width: 38%; vertical-align: top;">Số tiền</td>
                            <td class="value" style="vertical-align: top; font-size: 12.5px;"><span class="font-bold text-foreground">+${amtStr}</span></td>
                        </tr>
                        <tr>
                            <td class="label" style="width: 38%; vertical-align: top;">Thời gian</td>
                            <td class="value" style="vertical-align: top; font-size: 12.5px;"><span class="text-foreground">${dateStr}</span></td>
                        </tr>
                        ${safeMsg ? `<tr>
                            <td class="label" style="width: 38%; vertical-align: top;">Lời nhắn</td>
                            <td class="value" style="vertical-align: top; font-size: 12.5px;"><div class="text-foreground whitespace-pre-wrap break-words leading-relaxed">${safeMsg}</div></td>
                        </tr>` : ''}
                    </table>

                    <div class="mt-4 pt-2">
                        <label class="flex items-center justify-between gap-3 p-3 bg-card rounded-lg border border-border cursor-pointer select-none">
                            <div class="min-w-0 pr-2">
                                <div class="text-xs font-bold text-foreground">
                                    Ủng hộ ẩn danh
                                </div>
                                <p id="donation-modal-anon-desc" class="text-[11px] text-muted-foreground mt-0.5 leading-normal">
                                    ${isAnon ? 'Khoản này đang được giấu tên trên danh sách tri ân.' : 'Khoản này đang được công khai tên trên danh sách tri ân.'}
                                </p>
                            </div>
                            <div class="relative shrink-0 flex items-center">
                                <input type="checkbox" id="donation-item-anon-toggle" class="custom-cb-input sr-only" ${isAnon ? 'checked' : ''} onchange="app.donate.onDetailAnonChange(this.checked)">
                                <div class="custom-cb-box shrink-0 shadow-sm" style="margin: 0 !important;">
                                    <i class="fa-solid fa-check"></i>
                                </div>
                            </div>
                        </label>
                    </div>

                    <p class="text-[11px] text-muted-foreground text-center leading-normal mt-3">
                        Cảm ơn bạn đã đồng hành cùng VNBUSARCHIVE! Khoản ủng hộ không được hoàn lại, chỉ dùng để duy trì dự án và không đi kèm đặc quyền nào so với người không ủng hộ.
                    </p>

                    <!-- Morphing Action Buttons Bar -->
                    <div class="mt-4 pt-1 flex items-center w-full relative" id="donation-modal-button-group">
                        <!-- Nút Hủy (Trái) -->
                        <div id="donation-modal-cancel-wrapper" class="overflow-hidden transition-all duration-300 ease-out shrink-0" style="width: 0px; opacity: 0; pointer-events: none; margin-right: 0px;">
                            <button type="button" onclick="app.donate.cancelDetailChanges()" class="w-full py-2.5 px-4 bg-card border border-border hover:bg-accent text-foreground rounded-lg text-xs font-bold transition shadow-sm whitespace-nowrap">
                                Hủy
                            </button>
                        </div>

                        <!-- Nút Đóng / Lưu (Phải) -->
                        <div id="donation-modal-main-wrapper" class="flex-1 min-w-0 transition-all duration-300 ease-out">
                            <button type="button" id="donation-modal-main-btn" onclick="app.donate.onMainBtnClick()" class="w-full py-2.5 px-4 bg-black text-white rounded-lg text-xs font-bold transition shadow-sm flex items-center justify-center gap-1.5 overflow-hidden">
                                <span id="donation-modal-main-label" class="inline-block transition-opacity duration-150">Đóng</span>
                            </button>
                        </div>
                    </div>
                </div>
            `;

            app.ui.showAlert(contentHtml, () => {}, null, { 
                title: 'Chi tiết khoản ủng hộ',
                iconHtml: '<i class="fa-solid fa-heart text-xl text-foreground"></i>',
                btnOkText: 'Đóng'
            });

            // Hide the default modal footer container so our custom animated buttons handle everything
            const okBtn = document.getElementById('custom-alert-ok-btn');
            if (okBtn && okBtn.parentElement) {
                okBtn.parentElement.style.display = 'none';
            }

            // Explicitly sync the checkbox DOM checked state
            const toggleEl = document.getElementById('donation-item-anon-toggle');
            if (toggleEl) {
                toggleEl.checked = isAnon;
            }
        },

        onDetailAnonChange: (isChecked) => {
            app.donate._activeDetailCurrentAnon = isChecked;
            const hasChanged = app.donate._activeDetailCurrentAnon !== app.donate._activeDetailInitialAnon;
            app.donate._detailHasChanged = hasChanged;

            const descEl = document.getElementById('donation-modal-anon-desc');
            if (descEl) {
                descEl.innerText = isChecked 
                    ? 'Khoản này đang được giấu tên trên danh sách tri ân.' 
                    : 'Khoản này đang được công khai tên trên danh sách tri ân.';
            }

            const cancelWrap = document.getElementById('donation-modal-cancel-wrapper');
            const mainLabel = document.getElementById('donation-modal-main-label');
            if (!cancelWrap || !mainLabel) return;

            if (app.donate._modalAnimTimeout) {
                clearTimeout(app.donate._modalAnimTimeout);
            }

            if (hasChanged) {
                // Thu nút chính về bên phải (chiếm 1 nửa), hiện nút Hủy bên trái
                cancelWrap.style.width = 'calc(50% - 4px)';
                cancelWrap.style.marginRight = '8px';
                cancelWrap.style.opacity = '1';
                cancelWrap.style.pointerEvents = 'auto';

                // Fade chữ "Đóng" thành "Lưu"
                mainLabel.style.opacity = '0';
                app.donate._modalAnimTimeout = setTimeout(() => {
                    if (app.donate._detailHasChanged) {
                        mainLabel.innerHTML = 'Lưu';
                        mainLabel.style.opacity = '1';
                    }
                }, 150);
            } else {
                // Thu gọn nút Hủy về 0, mở rộng nút chính thành full width về bên trái
                cancelWrap.style.width = '0px';
                cancelWrap.style.marginRight = '0px';
                cancelWrap.style.opacity = '0';
                cancelWrap.style.pointerEvents = 'none';

                // Fade chữ "Lưu" trở lại "Đóng"
                mainLabel.style.opacity = '0';
                app.donate._modalAnimTimeout = setTimeout(() => {
                    if (!app.donate._detailHasChanged) {
                        mainLabel.innerHTML = 'Đóng';
                        mainLabel.style.opacity = '1';
                    }
                }, 150);
            }
        },

        cancelDetailChanges: () => {
            const toggle = document.getElementById('donation-item-anon-toggle');
            if (toggle) {
                toggle.checked = app.donate._activeDetailInitialAnon;
            }
            app.donate.onDetailAnonChange(app.donate._activeDetailInitialAnon);
        },

        saveDetailChanges: async () => {
            const orderCode = app.donate._activeDetailOrderCode;
            const targetAnon = app.donate._activeDetailCurrentAnon;
            const mainBtn = document.getElementById('donation-modal-main-btn');
            const mainLabel = document.getElementById('donation-modal-main-label');

            if (mainBtn && mainLabel) {
                mainBtn.disabled = true;
                mainLabel.innerHTML = '<span class="tracker-dots tracker-dots-sm mr-1.5" aria-hidden="true"><span></span><span></span><span></span></span> Đang lưu...';
            }

            try {
                const headers = { 'Content-Type': 'application/json' };
                if (window.sb && window.sb.auth) {
                    const { data: { session } } = await window.sb.auth.getSession();
                    if (session?.access_token) {
                        headers['Authorization'] = `Bearer ${session.access_token}`;
                    }
                }

                const res = await fetch('/api/donate/toggle-anonymous', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                        orderCode: Number(orderCode),
                        is_anonymous: targetAnon
                    })
                });

                const resData = await res.json();
                if (!res.ok || !resData.success) {
                    throw new Error(resData.error || 'Lỗi khi cập nhật trạng thái');
                }

                // Update caches
                app.donate._activeDetailInitialAnon = targetAnon;
                const item = app.donate._profileCache?.[orderCode];
                if (item) item.is_anonymous = targetAnon;

                // Morph back to single full-width "Đóng" button
                app.donate._detailHasChanged = false;
                const cancelWrap = document.getElementById('donation-modal-cancel-wrapper');
                if (cancelWrap) {
                    cancelWrap.style.width = '0px';
                    cancelWrap.style.marginRight = '0px';
                    cancelWrap.style.opacity = '0';
                    cancelWrap.style.pointerEvents = 'none';
                }
                if (mainLabel) {
                    mainLabel.style.opacity = '0';
                    setTimeout(() => {
                        mainLabel.innerHTML = 'Đóng';
                        mainLabel.style.opacity = '1';
                    }, 150);
                }

                // Refresh home supporters list in real-time with force bypass
                if (typeof app.donate.loadHomeSupporters === 'function') {
                    app.donate.loadHomeSupporters(true);
                }

                if (app.toast && app.toast.show) {
                    app.toast.show('success', 'Đã lưu', 'Cập nhật trạng thái hiển thị thành công.');
                }

            } catch (err) {
                console.error('Error saving anonymity setting:', err);
                app.ui.showAlert('Không thể lưu thay đổi: ' + err.message);
            } finally {
                if (mainBtn) {
                    mainBtn.disabled = false;
                }
            }
        }
    }
});
