<!DOCTYPE html>
<html lang="vi">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>VNBUSARCHIVE</title>
    <link rel="icon" href="https://files.catbox.moe/8clypc.png">
    <meta name="title" content="VNBUSARCHIVE">
    <meta name="description" content="Hệ thống database xe buýt/khách">
    <meta property="og:type" content="website">
    <meta property="og:url" content="vnbusarchive.qzz.io">
    <meta property="og:title" content="VNBUSARCHIVE">
    <meta property="og:description" content="Hệ thống database xe buýt/khách">
    <meta property="og:image" content="https://files.catbox.moe/ddvw49.png">
    <meta property="twitter:card" content="summary_large_image">
    <meta property="twitter:url" content="vnbusarchive.qzz.io">
    <meta property="twitter:title" content="VNBUSARCHIVE">
    <meta property="twitter:description" content="Hệ thống database xe buýt/khách">
    <meta property="twitter:image" content="https://files.catbox.moe/ddvw49.png">
    <meta name="theme-color" content="#FFFFFF">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link
        href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=League+Spartan:wght@700;800&family=Montserrat:wght@400;700;900&display=swap"
        rel="stylesheet">
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/Sortable/1.15.0/Sortable.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.0.6/purify.min.js"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <script src="https://www.google.com/recaptcha/api.js" async defer></script>
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/exif-js"></script>
    <script defer src="https://cdn.jsdelivr.net/npm/alpinejs@3.14.8/dist/cdn.min.js"></script>

    <script>
        document.addEventListener('alpine:init', () => {
            Alpine.data('authForm', () => ({
                mode: 'login',
                backgrounds: [
                    // UUID của finn
                    { url: 'https://i.postimg.cc/RhfxYJTw/IMG-8120.jpg', authorId: 'b073ffb7-4df3-40bc-a83b-619192979c15' },
                    { url: 'https://i.postimg.cc/CLQb7ZQ4/IMG-8111.jpg', authorId: 'b073ffb7-4df3-40bc-a83b-619192979c15' },
                    { url: 'https://i.postimg.cc/SKrYPgdT/IMG-8588.jpg', authorId: 'b073ffb7-4df3-40bc-a83b-619192979c15' },
                    // UUID của koro21ABno1fan
                    { url: 'https://i.postimg.cc/cLgZtJ20/IMG-0417.avif', authorId: '723187ab-4859-4e70-9088-b3d18a95cad0' },
                    { url: 'https://i.postimg.cc/8zJDfC91/IMG-4693.avif', authorId: '723187ab-4859-4e70-9088-b3d18a95cad0' },
                    { url: 'https://i.postimg.cc/K8kF3YwF/IMG-6028.avif', authorId: '723187ab-4859-4e70-9088-b3d18a95cad0' },
                    // UUID của user 211f5d63-15f6-48ae-a02a-06e14f5d5796
                    { url: 'https://i.postimg.cc/mZvwC0ZH/IMG-4330.avif', authorId: '211f5d63-15f6-48ae-a02a-06e14f5d5796' },
                    { url: 'https://i.postimg.cc/05Mn68vr/IMG-4345.avif', authorId: '211f5d63-15f6-48ae-a02a-06e14f5d5796' },
                    { url: 'https://i.postimg.cc/59YgHxJ6/IMG-4730.avif', authorId: '211f5d63-15f6-48ae-a02a-06e14f5d5796' }
                ],
                currentBg: { url: '', author: 'Đang tải...', link: '#' },
                authorCache: {},

                async loadRandomBg() {
                    const selectedBg = this.backgrounds[Math.floor(Math.random() * this.backgrounds.length)];
                    this.currentBg = { url: selectedBg.url, author: 'Đang tải...', link: '#' };

                    if (this.authorCache[selectedBg.authorId]) {
                        this.currentBg.author = this.authorCache[selectedBg.authorId];
                        this.currentBg.link = `/user/${encodeURIComponent(this.currentBg.author)}`;
                    } else {
                        try {
                            const { data, error } = await window.sb.from('profiles').select('username').eq('id', selectedBg.authorId).single();
                            if (!error && data && data.username) {
                                this.authorCache[selectedBg.authorId] = data.username;
                                this.currentBg.author = data.username;
                                this.currentBg.link = `/user/${encodeURIComponent(data.username)}`;
                            } else {
                                this.currentBg.author = 'Người dùng ẩn danh';
                            }
                        } catch (err) {
                            this.currentBg.author = 'Người dùng ẩn danh';
                        }
                    }
                },

                init() {
                    // Vẫn load 1 lần lúc đầu
                    this.loadRandomBg();
                }
            }));
        });
    </script>

    <script>
        tailwind.config = {
            theme: {
                extend: {
                    fontFamily: {
                        sans: ['"Be Vietnam Pro"', 'sans-serif'],
                        logo: ['"League Spartan"', 'sans-serif'],
                        watermark: ['"Montserrat"', 'sans-serif'],
                    },
                    colors: {
                        'vbs-dark': '#09090b',
                        'vbs-blue': '#18181b',
                        'vbs-gray': '#f4f4f5',
                        'vbs-border': '#e4e4e7',
                        'vbs-hover': '#27272a',
                    },
                    boxShadow: {
                        'island': '0 4px 20px -2px rgba(0, 0, 0, 0.1)',
                    }
                }
            }
        }
    </script>

    <style>
        body {
            background-color: #fafafa;
            color: #09090b;
        }

        .data-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.875rem;
        }

        .data-table td,
        .data-table th {
            padding: 12px 16px;
            border-bottom: 1px solid #e4e4e7;
        }

        .data-table tr:last-child td {
            border-bottom: none;
        }

        .data-table .label {
            font-weight: 500;
            color: #71717a;
            width: 35%;
        }

        .data-table .value {
            font-weight: 500;
            color: #09090b;
        }

        .info-table {
            width: 100%;
            border-collapse: separate;
            border-spacing: 0;
            font-size: 0.875rem;
            margin-bottom: 20px;
            border: 1px solid #e4e4e7;
            border-radius: 6px;
            overflow: hidden;
        }

        .info-table td {
            padding: 8px 12px;
            border-bottom: 1px solid #e4e4e7;
            vertical-align: middle;
        }

        .info-table tr:last-child td {
            border-bottom: none;
        }

        .info-table .label {
            background-color: #f4f4f5;
            width: 30%;
            color: #09090b;
            font-weight: 600;
            border-right: 1px solid #e4e4e7;
        }

        .info-table .value-cell {
            background-color: #fff;
            padding: 0;
            position: relative;
        }

        .info-input {
            width: 100%;
            border: none;
            padding: 8px 12px;
            font-weight: 500;
            color: #09090b;
            background: transparent;
            outline: none;
            font-size: 0.875rem;
        }

        .info-input:read-only {
            background: transparent;
            color: #09090b;
        }

        .info-input:not(:read-only) {
            background: #fff;
            box-shadow: inset 0 0 0 2px #18181b;
            color: #09090b;
        }

        select.info-input:disabled {
            background: transparent;
            color: #09090b;
            opacity: 1;
        }

        .info-input.clickable-search:read-only {
            cursor: pointer;
            transition: color 0.2s;
        }

        .info-input.clickable-search:read-only:hover {
            color: #18181b;
            text-decoration: underline;
        }

        .history-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.8rem;
        }

        .history-table th {
            background-color: #f4f4f5;
            text-align: left;
            padding: 10px;
            border-bottom: 1px solid #e4e4e7;
            font-weight: 600;
            text-transform: uppercase;
            color: #71717a;
            font-size: 0.7rem;
            letter-spacing: 0.05em;
        }

        .history-table td {
            padding: 10px;
            border-bottom: 1px solid #e4e4e7;
            background: white;
            color: #09090b;
        }

        .nav-link {
            color: #52525b;
            transition: color 0.2s;
            font-weight: 500;
        }

        .nav-link:hover {
            color: #000;
        }

        .view-section {
            display: none;
            animation: fadeIn 0.3s ease-in-out;
        }

        .view-section.active {
            display: block;
        }

        @keyframes fadeIn {
            from {
                opacity: 0;
                transform: translateY(5px);
            }

            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        .auth-modal {
            display: none;
            position: fixed;
            z-index: 1000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.4);
            backdrop-filter: blur(4px);
            align-items: center;
            justify-content: center;
        }

        .auth-box {
            background-color: white;
            padding: 2.5rem;
            border-radius: 8px;
            width: 100%;
            max-width: 400px;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
            border: 1px solid #e4e4e7;
        }

        .tab-btn {
            border-bottom: 2px solid transparent;
            color: #71717a;
            font-weight: 500;
            transition: all 0.2s;
        }

        .tab-btn.active {
            border-bottom: 2px solid #18181b;
            color: #18181b;
            font-weight: 700;
        }

        .draggable-item {
            cursor: move;
        }

        .draggable-item.sortable-ghost {
            opacity: 0.4;
            background: #f4f4f5;
        }

        .stats-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
            margin-top: 20px;
        }

        .stat-item {
            background: #fff;
            border: 1px solid #e4e4e7;
            padding: 16px;
            text-align: center;
            border-radius: 8px;
            box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        }

        .stat-value {
            display: block;
            font-size: 1.5rem;
            font-weight: 700;
            color: #18181b;
            letter-spacing: -0.02em;
        }

        .stat-label {
            font-size: 0.7rem;
            color: #71717a;
            text-transform: uppercase;
            font-weight: 600;
            margin-top: 4px;
            display: block;
        }

        .profile-photo-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
            margin-top: 20px;
        }

        @media(min-width: 768px) {
            .profile-photo-grid {
                grid-template-columns: repeat(4, 1fr);
            }
        }

        .profile-photo-item {
            position: relative;
            aspect-ratio: 3/2;
            overflow: hidden;
            border-radius: 6px;
            border: 1px solid #e4e4e7;
            transition: transform 0.2s;
        }

        .profile-photo-item:hover {
            transform: scale(1.02);
        }

        .profile-photo-item img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

        .admin-card {
            background: white;
            border: 1px solid #e4e4e7;
            border-radius: 8px;
            overflow: hidden;
            margin-bottom: 12px;
            box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        }

        .admin-card-header {
            padding: 12px;
            background: #f4f4f5;
            border-bottom: 1px solid #e4e4e7;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .admin-card-body {
            padding: 12px;
        }

        .admin-input {
            width: 100%;
            border: 1px solid #e4e4e7;
            padding: 6px;
            font-size: 0.85rem;
            margin-bottom: 8px;
            border-radius: 4px;
        }

        .admin-input:focus {
            border-color: #18181b;
            outline: none;
        }

        .admin-label {
            font-size: 0.7rem;
            font-weight: 600;
            color: #71717a;
            margin-bottom: 4px;
            display: block;
        }

        .btn-loading {
            opacity: 0.7;
            cursor: not-allowed;
            pointer-events: none;
        }

        .wm-draggable {
            position: absolute;
            cursor: move;
            user-select: none;
            z-index: 20;
            color: white;
            font-family: 'Montserrat', sans-serif;
            font-weight: 700;
            opacity: 0.5;
            white-space: nowrap;
            transition: opacity 0.2s, border 0.2s, color 0.2s;
            padding: 5px 10px;
            border: 1px solid transparent;
            font-size: clamp(10px, 4.5vw, 40px);
        }

        .wm-draggable.wm-active {
            border: 1px dashed white;
            background-color: rgba(0, 0, 0, 0.2);
            opacity: 1;
        }

        .wm-draggable.wm-black {
            color: black;
        }

        .no-select {
            -webkit-user-select: none;
            -moz-user-select: none;
            -ms-user-select: none;
            user-select: none;
            touch-action: none;
        }

        #preview-footer-bar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 0 10px;
        }

        .footer-text-left {
            font-family: 'Montserrat', sans-serif;
            font-weight: 900;
            font-style: italic;
            color: white;
            font-size: clamp(6px, 1.8vw, 14px);
        }

        .footer-text-right {
            font-family: 'Montserrat', sans-serif;
            font-weight: 700;
            color: white;
            font-size: clamp(6px, 1.8vw, 14px);
        }

        #detail-map,
        #upload-map {
            width: 100%;
            height: 150px;
            z-index: 1;
            border-radius: 4px;
        }

        .filter-menu {
            display: none;
            position: absolute;
            top: 100%;
            right: 0;
            background: white;
            border: 1px solid #e4e4e7;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
            border-radius: 6px;
            width: 220px;
            z-index: 60;
            margin-top: 8px;
            padding: 4px;
        }

        .filter-menu.active {
            display: block;
        }

        .filter-item {
            padding: 8px 12px;
            cursor: pointer;
            font-size: 0.85rem;
            color: #09090b;
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-radius: 4px;
        }

        .filter-item:hover {
            background-color: #f4f4f5;
        }

        .filter-item.selected {
            font-weight: 600;
            color: #18181b;
            background-color: #f4f4f5;
        }

        .filter-item i {
            width: 20px;
            text-align: center;
        }

        .zoom-img-cursor {
            cursor: zoom-in;
        }

        .zoom-img-active {
            cursor: zoom-out;
            transform: scale(2);
        }

        .suggestion-box {
            position: absolute;
            top: 100%;
            left: 0;
            width: 100%;
            background: white;
            border: 1px solid #e4e4e7;
            border-top: none;
            max-height: 150px;
            overflow-y: auto;
            z-index: 9999;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
            display: none;
            border-bottom-left-radius: 6px;
            border-bottom-right-radius: 6px;
        }

        .suggestion-box.active {
            display: block;
        }

        .suggestion-item {
            padding: 8px 12px;
            cursor: pointer;
            font-size: 0.85rem;
        }

        .suggestion-item:hover {
            background-color: #f4f4f5;
            color: #18181b;
        }

        ::-webkit-scrollbar {
            width: 6px;
            height: 6px;
        }

        ::-webkit-scrollbar-track {
            background: transparent;
        }

        ::-webkit-scrollbar-thumb {
            background: #d4d4d8;
            border-radius: 3px;
        }

        ::-webkit-scrollbar-thumb:hover {
            background: #a1a1aa;
        }

        body.no-scroll {
            overflow: hidden;
        }

        .modal-content-enter {
            animation: modalIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .modal-content-leave {
            animation: modalOut 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes modalIn {
            from {
                opacity: 0;
                transform: scale(0.95) translateY(10px);
            }

            to {
                opacity: 1;
                transform: scale(1) translateY(0);
            }
        }

        @keyframes modalOut {
            from {
                opacity: 1;
                transform: scale(1) translateY(0);
            }

            to {
                opacity: 0;
                transform: scale(0.95) translateY(10px);
            }
        }

        .notification-dropdown {
            display: none;
            position: absolute;
            top: 100%;
            right: 0;
            width: 320px;
            background: white;
            border: 1px solid #e4e4e7;
            border-radius: 8px;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
            z-index: 60;
            margin-top: 10px;
            max-height: 400px;
            overflow-y: auto;
        }

        .notification-dropdown.active {
            display: block;
        }

        .notif-item {
            padding: 12px;
            border-bottom: 1px solid #f4f4f5;
            font-size: 0.8rem;
            transition: background 0.2s;
        }

        .notif-item:hover {
            background-color: #fafafa;
        }

        .notif-item.unread {
            background-color: #f0f9ff;
        }

        .notif-item:last-child {
            border-bottom: none;
        }

        .notif-time {
            font-size: 0.7rem;
            color: #a1a1aa;
            margin-top: 4px;
        }

        .badge-count {
            position: absolute;
            top: -5px;
            right: -5px;
            background-color: #ef4444;
            color: white;
            font-size: 0.6rem;
            padding: 2px 5px;
            border-radius: 99px;
            font-weight: bold;
            display: none;
        }

        /* --- CODE THÊM VÀO: CSS CHO BADGE --- */
        .badge-shiny {
            position: relative;
            overflow: hidden;
            display: inline-flex;
            align-items: center;
            padding: 0.1rem 0.3rem;
            border-radius: 0.2rem;
            font-size: 0.55rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.03em;
            color: white;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
            vertical-align: middle;
            margin-left: 4px;
            user-select: none;
            line-height: 1;
        }

        .badge-shiny::after {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 40%;
            height: 100%;
            background: linear-gradient(to right, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.5) 50%, rgba(255, 255, 255, 0) 100%);
            animation: shine 3s infinite;
            transform: skewX(-20deg);
        }

        @keyframes shine {
            0% {
                left: -100%;
            }

            15% {
                left: 200%;
            }

            100% {
                left: 200%;
            }
        }

        .badge-admin {
            background: linear-gradient(135deg, #eab308, #ca8a04);
        }

        .badge-manager {
            background: linear-gradient(135deg, #4f46e5, #a855f7);
        }

        .badge-top1 {
            background: linear-gradient(135deg, #fbbf24, #b45309);
        }

        .badge-top2 {
            background: linear-gradient(135deg, #9ca3af, #4b5563);
        }

        .badge-top3 {
            background: linear-gradient(135deg, #d97706, #78350f);
        }

        /* --- CSS CHO BLUR PANEL --- */
        .blur-panel {
            position: absolute;
            background: rgba(255, 255, 255, 0.05);
            /* Rất trong suốt */
            backdrop-filter: blur(15px);
            /* Hiệu ứng kính mờ */
            -webkit-backdrop-filter: blur(15px);
            border: 1.5px dashed rgba(255, 255, 255, 0.8);
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.3);
            min-width: 40px;
            min-height: 40px;
            width: 100px;
            height: 60px;
            z-index: 5;
            /* Đã đổi từ 15 thành 5 để nằm dưới footer */
            resize: both;
            /* Cho phép thay đổi kích thước */
            overflow: hidden;
            cursor: move;
        }

        .blur-panel:hover {
            border-color: #fff;
            background: rgba(255, 255, 255, 0.1);
        }

        .blur-panel .delete-blur {
            position: absolute;
            top: 0;
            right: 0;
            background: rgba(239, 68, 68, 0.9);
            color: white;
            border: none;
            width: 20px;
            height: 20px;
            font-size: 10px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            border-bottom-left-radius: 4px;
        }

        .blur-panel::after {
            content: '◢';
            position: absolute;
            bottom: 0px;
            right: 2px;
            font-size: 10px;
            color: white;
            pointer-events: none;
            opacity: 0.8;
        }

        /* --- CSS CHO BẢNG TIN MARKDOWN --- */
        .markdown-body {
            color: #18181b;
            font-size: 0.9rem;
            line-height: 1.6;
        }

        .markdown-body h1 {
            font-size: 1.5rem;
            font-weight: 800;
            margin-bottom: 1rem;
            margin-top: 1.5rem;
            color: #000;
        }

        .markdown-body h2 {
            font-size: 1.25rem;
            font-weight: 700;
            margin-bottom: 0.75rem;
            margin-top: 1.25rem;
            border-bottom: 1px solid #e4e4e7;
            padding-bottom: 0.3rem;
        }

        .markdown-body h3 {
            font-size: 1.1rem;
            font-weight: 600;
            margin-bottom: 0.5rem;
            margin-top: 1rem;
        }

        .markdown-body p {
            margin-bottom: 1rem;
        }

        .markdown-body a {
            color: #2563eb;
            text-decoration: none;
            font-weight: 500;
        }

        .markdown-body a:hover {
            text-decoration: underline;
        }

        .markdown-body strong {
            font-weight: 700;
            color: #000;
        }

        .markdown-body em {
            font-style: italic;
        }

        .markdown-body ul {
            list-style-type: disc;
            padding-left: 1.5rem;
            margin-bottom: 1rem;
        }

        .markdown-body ol {
            list-style-type: decimal;
            padding-left: 1.5rem;
            margin-bottom: 1rem;
        }

        .markdown-body li {
            margin-bottom: 0.25rem;
        }

        .markdown-body blockquote {
            border-left: 4px solid #d4d4d8;
            padding-left: 1rem;
            color: #52525b;
            font-style: italic;
            margin-bottom: 1rem;
            background: #f4f4f5;
            padding: 0.5rem 1rem;
            border-radius: 0 4px 4px 0;
        }

        .markdown-body img {
            max-width: 100%;
            height: auto;
            border-radius: 6px;
            margin: 1rem 0;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }

        .markdown-body hr {
            border: 0;
            border-top: 1px solid #e4e4e7;
            margin: 1.5rem 0;
        }

        .markdown-body code {
            background: #f4f4f5;
            padding: 0.2rem 0.4rem;
            border-radius: 3px;
            font-family: monospace;
            font-size: 0.8em;
            color: #ef4444;
        }

        .news-card {
            transition: all 0.2s;
            border: 1px solid transparent;
        }

        .news-card:hover {
            background-color: #f4f4f5;
        }

        .news-card.active {
            background-color: #fff;
            border-color: #000;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
            border-left: 3px solid #000;
        }

        /* ------------------------------------ */
        @media (max-width: 768px) {
            .notification-dropdown {
                position: fixed;
                top: 75px;
                left: 1rem;
                right: 1rem;
                width: auto;
            }
        }

        /* --- CSS LOADING SCREEN --- */
        #loading-screen {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: #ffffff;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            z-index: 9999;
        }

        .brand-container {
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .logo {
            height: 80px;
            object-fit: contain;
            position: relative;
            z-index: 2;
        }

        .text-wrapper {
            display: grid;
            grid-template-columns: 0fr;
            opacity: 0;
            animation: slideOut 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.6s forwards;
        }

        .text-inner {
            overflow: hidden;
            white-space: nowrap;
        }

        .text-inner span {
            font-family: 'Montserrat', sans-serif;
            font-weight: 800;
            font-style: italic;
            font-size: 2.5rem;
            letter-spacing: 2px;
            padding-left: 15px;
            display: block;
            padding-right: 5px;
            color: #000;
        }

        .spinner {
            position: absolute;
            bottom: 15%;
            width: 40px;
            height: 40px;
            border: 4px solid rgba(0, 0, 0, 0.1);
            border-left-color: #000000;
            border-radius: 50%;
            animation: spin 1s linear infinite;
        }

        @media (max-width: 768px) {
            .logo {
                height: 60px;
            }

            .text-inner span {
                font-size: 1.8rem;
                padding-left: 12px;
            }
        }

        @media (max-width: 480px) {
            .logo {
                height: 45px;
            }

            .text-inner span {
                font-size: 1.25rem;
                letter-spacing: 1px;
                padding-left: 8px;
            }

            .spinner {
                width: 30px;
                height: 30px;
                border-width: 3px;
                bottom: 12%;
            }
        }

        @keyframes slideOut {
            0% {
                grid-template-columns: 0fr;
                opacity: 0;
            }

            100% {
                grid-template-columns: 1fr;
                opacity: 1;
            }
        }

        @keyframes spin {
            0% {
                transform: rotate(0deg);
            }

            100% {
                transform: rotate(360deg);
            }
        }

        /* --- CSS CHO MỤC ĐỀ XUẤT --- */
        .bg-gradient-animated {
            /* Góc 135 độ (chéo từ trên trái xuống dưới phải), pha các tone xanh nhạt và hồng nhạt */
            background: linear-gradient(135deg, #a1c4fd, #c2e9fb, #ffdde1, #fbc2eb);
            background-size: 300% 300%;
            animation: gradientMove 10s ease-in-out infinite;
        }

        @keyframes gradientMove {
            0% {
                background-position: 0% 0%;
            }

            50% {
                background-position: 100% 100%;
            }

            100% {
                background-position: 0% 0%;
            }
        }

        [x-cloak] {
            display: none !important;
        }

        .fade-zoom-in {
            animation: fadeZoomIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes fadeZoomIn {
            from {
                opacity: 0;
                transform: scale(0.95) translateY(10px);
            }

            to {
                opacity: 1;
                transform: scale(1) translateY(0);
            }
        }

        /* Auth page: cần flex khi active, nhưng phải ẩn khi không active */
        #auth.active {
            display: flex !important;
        }
    </style>
</head>

<body class="antialiased">

    <!-- LOADING SCREEN -->
    <div id="loading-screen">
        <div class="brand-container">
            <img src="https://wsrv.nl/?url=https://files.catbox.moe/crxvn6.png&we" alt="VNBUSARCHIVE Logo" class="logo" decoding="async">
            <div class="text-wrapper">
                <div class="text-inner"><span>VNBUSARCHIVE</span></div>
            </div>
        </div>
        <div class="spinner"></div>
    </div>

    <!-- APP CONTAINER (Bị ẩn lúc đầu) -->
    <div id="app-container" style="display: none; opacity: 0; transition: opacity 0.5s ease-in-out;">

        <div id="custom-alert-modal"
            class="hidden fixed inset-0 z-[5000] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div id="custom-alert-content"
                class="bg-white rounded-lg shadow-2xl max-w-sm w-full border border-gray-200 overflow-hidden transform transition-all">
                <div class="p-5 text-center">
                    <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-gray-100 mb-4"
                        id="custom-alert-icon">
                        <i class="fa-solid fa-bell text-xl text-black"></i>
                    </div>
                    <!-- Đã thêm ID cho title -->
                    <h3 id="custom-alert-title" class="text-lg font-bold text-gray-900 mb-2">Thông báo</h3>
                    <!-- THÊM THẺ IMG NÀY ĐỂ HIỂN THỊ ẢNH TEST -->
                    <img id="custom-alert-img" src=""
                        class="hidden w-full h-auto object-cover rounded-md mb-3 border border-gray-200 shadow-sm max-h-[250px]">
                    <p id="custom-alert-msg" class="text-sm text-gray-500"></p>
                </div>
                <div class="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                    <!-- Đã thêm ID: custom-alert-ok-btn -->
                    <button type="button" id="custom-alert-ok-btn" onclick="app.ui.closeAlert(true)"
                        class="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-black text-base font-medium text-white hover:bg-gray-800 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm transition">
                        Đồng ý
                    </button>
                    <button type="button" id="custom-alert-cancel-btn" onclick="app.ui.closeAlert(false)"
                        class="hidden mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm transition">
                        Hủy
                    </button>
                </div>
            </div>
        </div>

        <!-- UPLOAD PROGRESS MODAL -->
        <div id="upload-progress-modal"
            class="hidden fixed inset-0 z-[6000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div id="up-progress-content"
                class="bg-white rounded-xl shadow-2xl max-w-sm w-full p-6 text-center transform border border-gray-200">
                <!-- Vòng tròn tiến trình -->
                <div class="relative w-24 h-24 mx-auto mb-5 flex justify-center items-center">
                    <svg class="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                        <circle cx="60" cy="60" r="54" fill="none" stroke="#f4f4f5" stroke-width="8" />
                        <circle id="up-progress-circle" cx="60" cy="60" r="54" fill="none" stroke="#18181b"
                            stroke-width="8" stroke-dasharray="339.29" stroke-dashoffset="339.29"
                            stroke-linecap="round" />
                    </svg>
                    <div id="up-progress-text"
                        class="absolute inset-0 flex items-center justify-center text-2xl font-bold text-black">
                        0%
                    </div>
                </div>

                <!-- Nội dung Text -->
                <h3 id="up-progress-title" class="text-lg font-bold text-gray-900 mb-1 transition-colors">Ảnh đang được
                    upload...</h3>
                <p id="up-progress-desc" class="text-sm text-gray-500 mb-2">Vui lòng không rời khỏi trang</p>

                <!-- Box hiện lỗi -->
                <div id="up-progress-error"
                    class="hidden text-[11px] text-red-700 bg-red-50 p-2.5 rounded-md border border-red-200 mt-4 font-medium break-words text-left">
                </div>

                <!-- Cụm Nút bấm -->
                <div id="up-progress-actions" class="hidden mt-6 flex gap-3 justify-center"></div>
            </div>
        </div>

        <!-- CUSTOM PROMPT MODAL -->
        <div id="custom-prompt-modal"
            class="hidden fixed inset-0 z-[5000] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div id="custom-prompt-content"
                class="bg-white rounded-lg shadow-2xl max-w-sm w-full border border-gray-200 overflow-hidden transform transition-all opacity-0 scale-95">
                <div class="p-5">
                    <h3 id="custom-prompt-title" class="text-lg font-bold text-gray-900 mb-2">Nhập thông tin</h3>
                    <p id="custom-prompt-msg" class="text-sm text-gray-500 mb-3"></p>
                    <textarea id="custom-prompt-input" rows="3"
                        class="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all"
                        placeholder="Nhập nội dung..."></textarea>
                </div>
                <div class="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                    <button type="button" id="custom-prompt-ok-btn"
                        class="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-black text-base font-medium text-white hover:bg-gray-800 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm transition">Xác
                        nhận</button>
                    <button type="button" onclick="app.ui.closePrompt(false)"
                        class="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm transition">Hủy</button>
                </div>
            </div>
        </div>

        <!-- DENY PROMPT MODAL (TỪ CHỐI ẢNH) -->
        <div id="deny-prompt-modal"
            class="hidden fixed inset-0 z-[5000] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
            <!-- Đổi nền modal thành xám nhạt (bg-gray-50) để làm nổi bật các "đảo" màu trắng bên trong -->
            <div id="deny-prompt-content"
                class="bg-gray-50 rounded-xl shadow-2xl max-w-lg w-full border border-gray-200 overflow-hidden transform transition-all opacity-0 scale-95 flex flex-col max-h-[90vh]">

                <!-- Phần Header -->
                <div class="p-5 border-b border-gray-200 shrink-0 bg-white rounded-t-xl">
                    <h3 id="deny-prompt-title" class="text-lg font-bold text-red-600 mb-1"><i
                            class="fa-solid fa-triangle-exclamation mr-2"></i>Từ chối ảnh</h3>
                    <p class="text-xs text-gray-500">Vui lòng chọn 1 trong 2 phương thức nhập lí do dưới đây.</p>
                </div>

                <!-- Phần Nội dung (Các Đảo) -->
                <div class="p-5 overflow-y-auto space-y-5">

                    <!-- Đảo 1: Lí do nhanh -->
                    <div>
                        <!-- Nút bấm Đảo 1 -->
                        <button type="button" id="btn-deny-quick" onclick="app.ui.toggleDenySection('quick')"
                            class="w-full bg-black text-white p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-black">
                            Lí do nhanh
                        </button>
                        <!-- Nội dung Đảo 1 -->
                        <div id="deny-section-quick"
                            class="mt-2 p-4 bg-white border border-gray-200 rounded-lg shadow-sm space-y-3 max-h-64 overflow-y-auto block">
                            <label class="flex items-start gap-2 cursor-pointer group">
                                <input type="checkbox" value="Ảnh chụp quá xa, không lấy xe làm chủ thể chính."
                                    class="deny-quick-cb mt-0.5 cursor-pointer accent-red-600">
                                <span class="text-xs text-gray-700 group-hover:text-black transition leading-snug">Ảnh
                                    chụp quá xa, không lấy xe làm chủ thể chính.</span>
                            </label>
                            <label class="flex items-start gap-2 cursor-pointer group">
                                <input type="checkbox"
                                    value="Xe bị cắt xén mất các bộ phận quan trọng (đầu, đuôi, nóc, bánh, gương chiếu hậu)."
                                    class="deny-quick-cb mt-0.5 cursor-pointer accent-red-600">
                                <span class="text-xs text-gray-700 group-hover:text-black transition leading-snug">Xe bị
                                    cắt xén mất các bộ phận quan trọng (đầu, đuôi, nóc, bánh, gương chiếu hậu).</span>
                            </label>
                            <label class="flex items-start gap-2 cursor-pointer group">
                                <input type="checkbox"
                                    value="Bố cục bị nghiêng lệch hoặc xe bị đẩy quá sát vào các mép ảnh."
                                    class="deny-quick-cb mt-0.5 cursor-pointer accent-red-600">
                                <span class="text-xs text-gray-700 group-hover:text-black transition leading-snug">Bố
                                    cục bị nghiêng lệch hoặc xe bị đẩy quá sát vào các mép ảnh.</span>
                            </label>
                            <label class="flex items-start gap-2 cursor-pointer group">
                                <input type="checkbox"
                                    value="Xe bị che khuất đáng kể bởi phương tiện khác, con người hoặc vật cản (cây cối, cột điện...)."
                                    class="deny-quick-cb mt-0.5 cursor-pointer accent-red-600">
                                <span class="text-xs text-gray-700 group-hover:text-black transition leading-snug">Xe bị
                                    che khuất đáng kể bởi phương tiện khác, con người hoặc vật cản (cây cối, cột
                                    điện...).</span>
                            </label>
                            <label class="flex items-start gap-2 cursor-pointer group">
                                <input type="checkbox"
                                    value="Không nhìn thấy hoặc không thể đọc được Biển kiểm soát (BKS) bằng mắt thường."
                                    class="deny-quick-cb mt-0.5 cursor-pointer accent-red-600">
                                <span class="text-xs text-gray-700 group-hover:text-black transition leading-snug">Không
                                    nhìn thấy hoặc không thể đọc được Biển kiểm soát (BKS) bằng mắt thường.</span>
                            </label>
                            <label class="flex items-start gap-2 cursor-pointer group">
                                <input type="checkbox"
                                    value="Ảnh bị mờ, nhòe (do rung tay, sai nét, hoặc mờ do chuyển động - motion blur)."
                                    class="deny-quick-cb mt-0.5 cursor-pointer accent-red-600">
                                <span class="text-xs text-gray-700 group-hover:text-black transition leading-snug">Ảnh
                                    bị mờ, nhòe (do rung tay, sai nét, hoặc mờ do chuyển động - motion blur).</span>
                            </label>
                            <label class="flex items-start gap-2 cursor-pointer group">
                                <input type="checkbox"
                                    value="Chất lượng kỹ thuật kém, bị lóa sáng nghiêm trọng hoặc thiếu sáng."
                                    class="deny-quick-cb mt-0.5 cursor-pointer accent-red-600">
                                <span class="text-xs text-gray-700 group-hover:text-black transition leading-snug">Chất
                                    lượng kỹ thuật kém, bị lóa sáng nghiêm trọng hoặc thiếu sáng.</span>
                            </label>
                            <label class="flex items-start gap-2 cursor-pointer group">
                                <input type="checkbox"
                                    value="Ảnh đã dùng AI upscale hoặc can thiệp làm thay đổi chi tiết xe nguyên bản."
                                    class="deny-quick-cb mt-0.5 cursor-pointer accent-red-600">
                                <span class="text-xs text-gray-700 group-hover:text-black transition leading-snug">Ảnh
                                    đã dùng AI upscale hoặc can thiệp làm thay đổi chi tiết xe nguyên bản.</span>
                            </label>
                            <label class="flex items-start gap-2 cursor-pointer group">
                                <input type="checkbox"
                                    value="Ảnh lấy từ nguồn khác, không phải do chính tay bạn chụp (vi phạm bản quyền)."
                                    class="deny-quick-cb mt-0.5 cursor-pointer accent-red-600">
                                <span class="text-xs text-gray-700 group-hover:text-black transition leading-snug">Ảnh
                                    lấy từ nguồn khác, không phải do chính tay bạn chụp (vi phạm bản quyền).</span>
                            </label>
                            <label class="flex items-start gap-2 cursor-pointer group">
                                <input type="checkbox" value="Ảnh có chèn watermark, logo hoặc chữ ký cá nhân."
                                    class="deny-quick-cb mt-0.5 cursor-pointer accent-red-600">
                                <span class="text-xs text-gray-700 group-hover:text-black transition leading-snug">Ảnh
                                    có chèn watermark, logo hoặc chữ ký cá nhân.</span>
                            </label>
                            <label class="flex items-start gap-2 cursor-pointer group">
                                <input type="checkbox"
                                    value="Chụp cận cảnh lộ rõ mặt người (tài xế, hành khách) nhưng chưa làm mờ/che chắn."
                                    class="deny-quick-cb mt-0.5 cursor-pointer accent-red-600">
                                <span class="text-xs text-gray-700 group-hover:text-black transition leading-snug">Chụp
                                    cận cảnh lộ rõ mặt người (tài xế, hành khách) nhưng chưa làm mờ/che chắn.</span>
                            </label>
                        </div>
                    </div>

                    <!-- Đảo 2: Nhập tay -->
                    <div>
                        <!-- Nút bấm Đảo 2 -->
                        <button type="button" id="btn-deny-custom" onclick="app.ui.toggleDenySection('custom')"
                            class="w-full bg-white text-gray-700 p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-gray-300 hover:bg-gray-50 hover:text-black">
                            Tự nhập lí do cụ thể
                        </button>
                        <!-- Nội dung Đảo 2 -->
                        <div id="deny-section-custom"
                            class="hidden mt-2 p-4 bg-white border border-gray-200 rounded-lg shadow-sm">
                            <textarea id="deny-custom-input" rows="4"
                                class="w-full border border-gray-300 rounded-md p-3 text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all resize-none"
                                placeholder="Nhập lí do từ chối cụ thể..."></textarea>
                        </div>
                    </div>

                </div>

                <!-- Footer Buttons -->
                <div
                    class="bg-white px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse shrink-0 border-t border-gray-200 rounded-b-xl">
                    <button type="button" id="deny-prompt-ok-btn"
                        class="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-bold text-white hover:bg-red-700 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm transition">Xác
                        nhận</button>
                    <button type="button" onclick="app.ui.closeDenyPrompt(false)"
                        class="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-bold text-gray-700 hover:bg-gray-50 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm transition">Hủy</button>
                </div>
            </div>
        </div>

        <!-- BẢNG TIN VNBUSARCHIVE MODAL -->
        <div id="newsboard-modal"
            class="hidden fixed inset-0 z-[4000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 md:p-6">
            <div id="newsboard-content"
                class="bg-white rounded-xl shadow-2xl w-full max-w-5xl h-[85vh] md:h-[75vh] flex flex-col overflow-hidden transform transition-all opacity-0 scale-95">

                <!-- Phần trên: Header -->
                <div class="bg-black text-white p-3 md:p-4 flex justify-between items-center shrink-0">
                    <h2 class="font-bold text-sm md:text-lg font-logo tracking-widest"><i
                            class="fa-solid fa-newspaper mr-2 text-yellow-400"></i>BẢNG TIN VNBUSARCHIVE</h2>
                    <button onclick="app.newsboard.close()"
                        class="text-gray-400 hover:text-white transition text-xl px-2"><i
                            class="fa-solid fa-xmark"></i></button>
                </div>

                <!-- Phần dưới chia 2 cột -->
                <div class="flex flex-col md:flex-row flex-1 overflow-hidden">
                    <!-- Bên trái: Mục lục (Danh sách tin) -->
                    <div class="w-full md:w-1/3 bg-gray-50 border-b md:border-b-0 md:border-r border-gray-200 overflow-y-auto p-3 shrink-0 h-1/3 md:h-full"
                        id="newsboard-toc">
                        <!-- Danh sách card render bằng JS -->
                    </div>

                    <!-- Bên phải: Nội dung chi tiết -->
                    <div class="w-full md:w-2/3 bg-white overflow-y-auto p-5 md:p-8 h-2/3 md:h-full relative">
                        <div class="max-w-2xl mx-auto">
                            <p id="news-date"
                                class="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2"></p>
                            <h1 id="news-title" class="text-2xl md:text-3xl font-bold text-black mb-6 leading-tight">
                            </h1>
                            <div id="news-body" class="markdown-body">
                                <!-- Nội dung markdown -->
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div id="upload-info-modal"
            class="hidden fixed inset-0 z-[3000] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div id="upload-info-content"
                class="bg-white rounded-lg shadow-2xl max-w-2xl w-full border border-gray-200 overflow-hidden flex flex-col max-h-[90vh]">
                <div class="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
                    <h3 class="font-bold text-lg text-black uppercase tracking-tight"><i
                            class="fa-solid fa-circle-info mr-2"></i>Hướng dẫn nhập liệu</h3>
                    <button onclick="app.ui.closeUploadInfo()"
                        class="text-gray-400 hover:text-red-500 transition text-xl"><i
                            class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="p-6 overflow-y-auto text-sm text-gray-700 space-y-4">
                    <div class="space-y-2">
                        <p class="font-bold text-black border-b border-gray-100 pb-1">Biển kiểm soát (Biển định danh)
                        </p>
                        <p>Chấp nhận các biển số dạng 29A1234, 29A12345 hoặc T1234567 (biển số tạm).</p>
                        <div class="bg-blue-50 p-2 rounded border border-blue-100 mt-1">
                            <p class="text-xs text-blue-800"><i class="fa-solid fa-lightbulb text-yellow-500"></i>
                                <b>Lưu ý biển định danh:</b> Nếu biển số được gắn sang một chiếc xe khác (Lên đời xe
                                mới), vui lòng thêm hậu tố <b>-1</b>, <b>-2</b> vào sau biển số để phân biệt (Phải thêm
                                theo thứ tự nhỏ đến lớn).</p>
                            <p class="text-[11px] text-blue-800 font-bold mt-1">Ví dụ: Lần 1: 29B12345 | Lần 2:
                                29B12345-1 | Lần 3: 29B12345-2</p>
                        </div>
                    </div>
                    <div class="space-y-2">
                        <p class="font-bold text-black border-b border-gray-100 pb-1">Ngày chụp</p>
                        <p>Ngày sẽ được tự động lấy từ metadata ảnh, nếu không nhận diện được vui lòng nhập tay.</p>
                    </div>
                    <div class="space-y-2">
                        <p class="font-bold text-black border-b border-gray-100 pb-1">Đơn vị vận hành</p>
                        <p>Vui lòng nhập đầy đủ tên đơn vị, ví dụ:</p>
                        <ul class="pl-4 space-y-1">
                            <li><i class="fa-solid fa-xmark text-red-500 w-5"></i> Vinbus</li>
                            <li><i class="fa-solid fa-check text-green-600 w-5"></i> Công ty TNHH Vận tải sinh thái
                                Vinbus</li>
                        </ul>
                    </div>
                    <div class="space-y-2">
                        <p class="font-bold text-black border-b border-gray-100 pb-1">Loại xe</p>
                        <p>Chọn đúng xe khách/xe buýt. Xin lưu ý xe tư nhân không có 2 cửa lên/xuống KHÔNG được coi là
                            xe buýt.</p>
                    </div>
                    <div class="space-y-2">
                        <p class="font-bold text-black border-b border-gray-100 pb-1">Tuyến</p>
                        <p>Với xe buýt chỉ nhập mỗi số tuyến (VD: 01), có thể viết chi tiết lộ trình tại phần ghi chú.
                            Với xe khách ghi điểm đầu - điểm cuối (VD: Hà Nội - Cẩm Phả).</p>
                    </div>
                    <div class="space-y-2">
                        <p class="font-bold text-black border-b border-gray-100 pb-1">Dòng xe</p>
                        <p>Vui lòng chọn một trong các gợi ý (nếu có), nếu không có gợi ý vui lòng nhập tên chi tiết
                            dòng xe, ví dụ:</p>
                        <ul class="pl-4 space-y-1">
                            <li><i class="fa-solid fa-xmark text-red-500 w-5"></i> THACO Garden</li>
                            <li><i class="fa-solid fa-check text-green-600 w-5"></i> THACO Garden TB79CT</li>
                        </ul>
                    </div>
                    <div class="space-y-2">
                        <p class="font-bold text-black border-b border-gray-100 pb-1">Vị trí chụp</p>
                        <p>Vui lòng nhập địa chỉ mà xe buýt đang đi qua (không phải vị trí chụp).</p>
                        <p class="italic text-xs text-gray-500">Lưu ý: Map có thể không chính xác, ưu tiên địa chỉ chữ.
                        </p>
                    </div>
                </div>
                <div class="bg-gray-50 px-4 py-3 border-t border-gray-200 text-right">
                    <button onclick="app.ui.closeUploadInfo()"
                        class="bg-black text-white px-4 py-2 rounded-md text-sm font-bold hover:bg-gray-800 transition">Đã
                        hiểu</button>
                </div>
            </div>
        </div>

        <div id="admin-zoom-modal"
            class="hidden fixed inset-0 z-[2000] bg-black/95 flex items-center justify-center p-4"
            onclick="app.admin.closeZoom()">
            <img id="admin-zoom-img" src=""
                class="max-w-full max-h-full object-contain transition-transform duration-300 zoom-img-cursor"
                onclick="event.stopPropagation(); this.classList.toggle('zoom-img-active');">
            <button onclick="app.admin.closeZoom()"
                class="absolute top-4 right-4 text-white hover:text-red-500 text-3xl z-[2001]"><i
                    class="fa-solid fa-xmark"></i></button>
            <div class="absolute bottom-4 left-0 w-full text-center text-white text-xs pointer-events-none">
                Click vào ảnh để phóng to/thu nhỏ
            </div>
        </div>

        <div id="auth"
            class="view-section fixed inset-0 z-[100] h-screen w-screen items-center justify-center overflow-hidden bg-[#121212]"
            x-data="authForm"
            @auth-opened.window="loadRandomBg()">
            <!-- Ảnh nền Random -->
            <div class="absolute inset-0 z-0 bg-[#121212]">
                <img :src="currentBg.url"
                    class="w-full h-full object-cover object-center transition-opacity duration-500" alt="Background">
            </div>

            <!-- Container Form -->
            <div
                class="relative z-10 w-full max-w-[450px] mx-4 h-auto max-h-[90vh] bg-white/70 backdrop-blur-2xl border border-white/60 rounded-3xl shadow-[0_8px_32px_0_rgba(0,0,0,0.2)] flex flex-col fade-zoom-in overflow-y-auto">

                <div class="p-8 md:p-10">
                    <!-- Header -->
                    <div class="flex items-center justify-center gap-3 mb-8">
                        <img src="https://wsrv.nl/?url=https://files.catbox.moe/crxvn6.png&we" alt="Logo" class="h-10 drop-shadow-sm" loading="lazy" decoding="async">
                        <h1
                            class="font-watermark font-extrabold italic text-2xl tracking-tight text-vbs-dark mt-1 drop-shadow-sm">
                            VNBUSARCHIVE
                        </h1>
                    </div>

                    <!-- Khối Tiêu đề Quên mật khẩu -->
                    <div x-show="mode === 'forgot'" x-cloak x-transition:enter="transition ease-out duration-300"
                        x-transition:enter-start="opacity-0 translate-y-2"
                        x-transition:enter-end="opacity-100 translate-y-0" class="text-center mb-8">
                        <h2 class="text-xl font-bold text-vbs-dark drop-shadow-sm mb-2">Khôi phục mật khẩu</h2>
                        <p class="text-sm font-medium text-vbs-dark/70 drop-shadow-sm">Nhập email của bạn để nhận liên
                            kết đặt lại mật khẩu.</p>
                    </div>

                    <!-- Tabs -->
                    <div x-show="mode !== 'forgot'" x-cloak
                        class="relative flex p-1.5 bg-white/60 backdrop-blur-md border border-white/70 rounded-full mb-8 shadow-inner">
                        <div class="absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] bg-white rounded-full shadow-sm transition-all duration-300 ease-out"
                            :class="mode === 'login' ? 'left-1.5' : 'left-[calc(50%+1.5px)]'"></div>

                        <button @click="mode = 'login'" type="button"
                            class="relative z-10 flex-1 py-2 text-sm font-bold uppercase tracking-wider rounded-full transition-colors"
                            :class="mode === 'login' ? 'text-vbs-dark' : 'text-vbs-dark/60 hover:text-vbs-dark'">Đăng
                            nhập</button>
                        <button @click="mode = 'register'" type="button"
                            class="relative z-10 flex-1 py-2 text-sm font-bold uppercase tracking-wider rounded-full transition-colors"
                            :class="mode === 'register' ? 'text-vbs-dark' : 'text-vbs-dark/60 hover:text-vbs-dark'">Đăng
                            ký</button>
                    </div>

                    <!-- Form -->
                    <form id="auth-form" class="space-y-5"
                        @submit.prevent="app.auth.mode = mode; app.auth.submitForm($event)">

                        <!-- Username -->
                        <div x-show="mode === 'register'" x-cloak
                            x-transition:enter="transition ease-out duration-300 origin-top"
                            x-transition:enter-start="opacity-0 -translate-y-3 scale-95"
                            x-transition:enter-end="opacity-100 translate-y-0 scale-100"
                            x-transition:leave="transition ease-in duration-200 origin-top"
                            x-transition:leave-start="opacity-100 translate-y-0 scale-100"
                            x-transition:leave-end="opacity-0 -translate-y-3 scale-95">
                            <label class="block text-sm font-semibold text-vbs-dark mb-1.5 drop-shadow-sm">Tên hiển
                                thị</label>
                            <div class="relative">
                                <span class="absolute inset-y-0 left-0 flex items-center pl-3 text-black"><i
                                        class="fa-solid fa-user w-4 h-4 mt-1 text-center"></i></span>
                                <input type="text" id="auth-username" maxlength="20" placeholder="Nhập tên của bạn"
                                    class="w-full border border-white/80 pl-10 pr-4 py-3 rounded-xl focus:outline-none focus:border-vbs-dark focus:ring-1 focus:ring-vbs-dark transition-colors text-sm bg-white/80 backdrop-blur-md placeholder-gray-500 shadow-inner">
                            </div>
                        </div>

                        <!-- Email -->
                        <div>
                            <label class="block text-sm font-semibold text-vbs-dark mb-1.5 drop-shadow-sm">Email</label>
                            <div class="relative">
                                <span class="absolute inset-y-0 left-0 flex items-center pl-3 text-black"><i
                                        class="fa-solid fa-envelope w-4 h-4 mt-1 text-center"></i></span>
                                <input type="email" id="auth-email" required placeholder="example@email.com"
                                    class="w-full border border-white/80 pl-10 pr-4 py-3 rounded-xl focus:outline-none focus:border-vbs-dark focus:ring-1 focus:ring-vbs-dark transition-colors text-sm bg-white/80 backdrop-blur-md placeholder-gray-500 shadow-inner">
                            </div>
                        </div>

                        <!-- Password -->
                        <div x-show="mode !== 'forgot'" x-cloak>
                            <label class="block text-sm font-semibold text-vbs-dark mb-1.5 drop-shadow-sm">Mật
                                khẩu</label>
                            <div class="relative">
                                <span class="absolute inset-y-0 left-0 flex items-center pl-3 text-black"><i
                                        class="fa-solid fa-lock w-4 h-4 mt-1 text-center"></i></span>
                                <input type="password" id="auth-password" autocomplete="current-password"
                                    placeholder="••••••••"
                                    class="w-full border border-white/80 pl-10 pr-4 py-3 rounded-xl focus:outline-none focus:border-vbs-dark focus:ring-1 focus:ring-vbs-dark transition-colors text-sm bg-white/80 backdrop-blur-md placeholder-gray-500 shadow-inner">
                            </div>
                        </div>

                        <div class="flex justify-end" x-show="mode === 'login'" x-cloak>
                            <button type="button" @click="mode = 'forgot'"
                                class="text-xs font-semibold text-vbs-dark/70 hover:text-vbs-dark transition-colors drop-shadow-sm">Quên
                                mật khẩu?</button>
                        </div>

                        <!-- reCAPTCHA -->
                        <div class="flex justify-center mt-2">
                            <div class="g-recaptcha transform scale-90 sm:scale-100 origin-center"
                                data-sitekey="6Le3y0AsAAAAAF22gIHpJK3OEDqTabRV3afqyYTp"></div>
                        </div>

                        <p id="auth-msg" class="text-xs text-center text-red-600 font-bold bg-white/80 backdrop-blur px-2 py-1 rounded-md empty:hidden shadow-sm"></p>

                        <button type="submit" id="auth-submit-btn"
                            class="w-full bg-vbs-dark text-white font-bold py-3.5 rounded-xl hover:bg-black transition-colors shadow-xl shadow-black/20 mt-2 flex justify-center items-center gap-2">
                            <span
                                x-text="mode === 'login' ? 'Đăng nhập vào hệ thống' : (mode === 'register' ? 'Tạo tài khoản mới' : 'Gửi link khôi phục')"></span>
                            <i class="fa-solid fa-arrow-right text-sm"></i>
                        </button>

                        <div class="text-center mt-6 flex flex-col gap-3">
                            <button type="button" x-show="mode === 'forgot'" x-cloak @click="mode = 'login'"
                                class="text-sm font-bold text-vbs-dark hover:underline transition-colors drop-shadow-sm">&larr;
                                Quay lại đăng nhập</button>
                            <button type="button" x-show="mode !== 'forgot'" onclick="window.location.href = '/'"
                                class="text-xs font-semibold text-vbs-dark/70 hover:text-vbs-dark transition-colors drop-shadow-sm">&larr;
                                Quay lại trang chủ</button>
                        </div>
                    </form>
                </div>
            </div>

            <div class="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 w-max max-w-[90vw]">
                <div
                    class="bg-white/60 backdrop-blur-md border border-white/70 px-5 py-2.5 rounded-full shadow-[0_8px_16px_rgba(0,0,0,0.15)] text-xs sm:text-sm font-medium text-vbs-dark flex items-center justify-center flex-wrap gap-1.5 transition-all hover:bg-white/80">
                    <span>Ảnh nền bởi</span>
                    <a :href="currentBg.link" class="font-bold hover:underline decoration-2 underline-offset-2"
                        x-text="currentBg.author"></a>
                    <span>trên</span>
                    <span
                        class="font-watermark font-extrabold italic tracking-wider text-[11px] sm:text-[13px] mt-[1px]">VNBUSARCHIVE</span>
                </div>
            </div>
        </div>

        <header class="fixed top-0 left-0 right-0 z-50 flex justify-center pt-4 px-4 pointer-events-none">
            <div
                class="w-full max-w-7xl bg-white/80 backdrop-blur-md border border-white/20 shadow-island rounded-2xl pointer-events-auto transition-all duration-300">
                <div class="flex flex-wrap md:flex-nowrap justify-between items-center px-4 py-2 md:h-16">
                    <a href="/" class="flex items-center gap-2 cursor-pointer md:mb-0 mr-auto no-underline shrink-0">
                        <img src="https://wsrv.nl/?url=https://files.catbox.moe/crxvn6.png&we" alt="VNBUSARCHIVE"
                            class="h-8 md:h-10 w-auto object-contain" decoding="async">
                    </a>

                    <nav
                        class="flex gap-4 text-sm font-semibold text-gray-600 items-center order-2 md:order-3 ml-2 md:ml-6 shrink-0">
                        <a href="https://discord.com/invite/BNWyqbuvwq" target="_blank" class="nav-link">
                            <i class="fa-brands fa-discord md:mr-1"></i> <span class="hidden md:inline">Discord</span>
                        </a>

                        <div class="relative" id="notification-container">
                            <button onclick="app.notifications.toggle()" class="nav-link relative">
                                <i class="fa-solid fa-bell md:mr-1"></i>
                                <span class="hidden md:inline">Thông báo</span>
                                <span id="notif-badge" class="badge-count">0</span>
                            </button>
                            <div id="notification-dropdown" class="notification-dropdown">
                                <div
                                    class="p-3 border-b border-gray-100 font-bold text-xs uppercase text-gray-500 flex justify-between items-center">
                                    <span>Thông báo</span>
                                    <div class="flex gap-3">
                                        <button onclick="app.newsboard.open()"
                                            class="text-[10px] text-green-600 hover:underline flex items-center gap-1"><i
                                                class="fa-solid fa-newspaper"></i> Mở bảng tin</button>
                                        <button onclick="app.notifications.markAllRead()"
                                            class="text-[10px] text-blue-600 hover:underline">Đã đọc tất cả</button>
                                    </div>
                                </div>
                                <div id="notif-list" class="max-h-64 overflow-y-auto">
                                    <div class="p-4 text-center text-gray-400 text-xs">Không có thông báo mới</div>
                                </div>
                            </div>
                        </div>

                        <a href="/profile" class="nav-link">
                            <i class="fa-solid fa-circle-user md:mr-1"></i> <span id="nav-username"
                                class="hidden md:inline">Tài khoản</span>
                        </a>
                        <a href="/admin" id="nav-admin"
                            class="hidden nav-link text-red-600 transition-colors duration-200">
                            <i id="nav-admin-icon" class="fa-solid fa-shield-halved md:mr-1"></i> <span
                                class="hidden md:inline">Admin</span>
                        </a>
                        <a href="/upload"
                            class="text-white bg-black px-4 py-2 rounded-md hover:bg-gray-800 transition shadow-sm text-xs md:text-sm">
                            <i class="fa-solid fa-upload md:mr-1"></i> <span class="hidden md:inline">Đăng ảnh</span>
                        </a>
                    </nav>

                    <div id="header-search-box"
                        class="w-full md:w-auto order-3 md:order-2 mt-3 md:mt-0 flex items-center border border-gray-200 rounded-md bg-gray-50/50 relative focus-within:ring-2 focus-within:ring-black/10 focus-within:bg-white transition-all">
                        <input type="text" id="search-input" placeholder="Tìm kiếm..."
                            class="px-3 py-2 text-sm outline-none w-full md:w-64 bg-transparent placeholder-gray-400">

                        <button id="btn-clear-search" onclick="app.views.loadHome()"
                            class="hidden text-gray-400 hover:text-red-500 px-2">
                            <i class="fa-solid fa-xmark"></i>
                        </button>

                        <div class="relative border-l border-gray-200">
                            <button id="btn-filter-toggle" onclick="app.search.toggleFilter()"
                                class="text-gray-500 hover:text-black px-3 py-2 h-full transition-colors"
                                title="Bộ lọc tìm kiếm">
                                <i class="fa-solid fa-filter"></i>
                            </button>
                            <div id="search-filter-menu" class="filter-menu">
                                <div
                                    class="p-2 bg-gray-50 border-b border-gray-100 text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                                    Tìm kiếm theo:</div>
                                <div class="filter-item selected" onclick="app.search.setFilter('all')"
                                    data-filter="all">
                                    <span>Tất cả</span> <i class="fa-solid fa-check opacity-0 check-icon"></i>
                                </div>
                                <div class="filter-item" onclick="app.search.setFilter('plate')" data-filter="plate">
                                    <span>Biển kiểm soát</span> <i class="fa-solid fa-check opacity-0 check-icon"></i>
                                </div>
                                <div class="filter-item" onclick="app.search.setFilter('route')" data-filter="route">
                                    <span>Số tuyến</span> <i class="fa-solid fa-check opacity-0 check-icon"></i>
                                </div>
                                <div class="filter-item" onclick="app.search.setFilter('operator')"
                                    data-filter="operator">
                                    <span>Đơn vị vận hành</span> <i class="fa-solid fa-check opacity-0 check-icon"></i>
                                </div>
                                <div class="filter-item" onclick="app.search.setFilter('model')" data-filter="model">
                                    <span>Dòng xe (Model)</span> <i class="fa-solid fa-check opacity-0 check-icon"></i>
                                </div>
                                <div class="filter-item" onclick="app.search.setFilter('uploader')"
                                    data-filter="uploader">
                                    <span>Người đăng</span> <i class="fa-solid fa-check opacity-0 check-icon"></i>
                                </div>
                                <div class="filter-item" onclick="app.search.setFilter('camera')" data-filter="camera">
                                    <span>Thiết bị chụp</span> <i class="fa-solid fa-check opacity-0 check-icon"></i>
                                </div>
                            </div>
                        </div>

                        <button onclick="app.handleSearch()"
                            class="text-gray-500 px-3 py-2 hover:text-black transition-colors">
                            <i class="fa-solid fa-magnifying-glass"></i>
                        </button>
                    </div>
                </div>
            </div>
        </header>

        <div class="h-28 md:h-24"></div>

        <main class="max-w-7xl mx-auto px-4 py-6 min-h-screen">

            <div id="home" class="view-section active">

                <div class="bg-white border border-vbs-border mb-8 rounded-lg shadow-sm overflow-hidden"
                    id="hero-section">
                    <div class="bg-white px-4 py-3 border-b border-vbs-border">
                        <h3 class="font-bold text-sm uppercase text-black tracking-wide">Ảnh được xem nhiều nhất</h3>
                    </div>
                    <div class="p-3 flex flex-col md:flex-row gap-3">
                        <div class="w-full md:w-3/5 relative group cursor-pointer bg-gray-100 rounded-md overflow-hidden"
                            id="hero-main">
                            <div class="w-full h-[400px] flex items-center justify-center text-gray-400">Đang tải dữ
                                liệu...</div>
                        </div>
                        <div class="w-full md:w-2/5 grid grid-cols-2 gap-3" id="hero-sub"></div>
                    </div>
                </div>

                <!-- MỤC DÀNH CHO BẠN -->
                <div id="recommendation-section"
                    class="hidden bg-gradient-animated border border-white/50 mb-8 rounded-lg shadow-md overflow-hidden p-4">
                    <h3
                        class="font-bold text-lg mb-3 tracking-tight text-gray-800 uppercase flex items-center gap-2 drop-shadow-sm">
                        <i class="fa-solid fa-sparkles text-pink-600"></i> Dành cho bạn
                    </h3>
                    <div id="rec-grid" class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                        <!-- Ảnh render bằng JS -->
                    </div>
                </div>

                <div
                    class="text-sm text-gray-500 mb-4 font-medium flex flex-col sm:flex-row sm:justify-between sm:items-end gap-2">
                    <div><span id="grid-title" class="text-black font-bold text-lg tracking-tight">Ảnh mới nhất đã được
                            duyệt</span></div>
                </div>

                <div id="search-profile-cards" class="hidden grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                </div>

                <div id="photo-grid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    <div class="col-span-full text-center py-10 text-gray-500"><i
                            class="fa-solid fa-circle-notch fa-spin"></i> Đang tải dữ liệu...</div>
                </div>

                <div id="load-more-container" class="text-center mt-10 hidden">
                    <button onclick="app.views.loadMorePhotos()"
                        class="bg-white border border-gray-300 text-gray-700 px-6 py-2.5 text-sm font-bold rounded-md hover:bg-gray-50 hover:border-gray-400 transition shadow-sm">
                        Xem thêm <i class="fa-solid fa-chevron-down ml-1"></i>
                    </button>
                </div>

                <div id="db-stats-section" class="mt-12 bg-white border border-vbs-border p-6 rounded-lg shadow-sm">
                    <h3
                        class="font-bold text-lg border-b border-gray-200 pb-3 mb-4 tracking-tight uppercase text-center text-gray-800">
                        THỐNG KÊ DATABASE</h3>
                    <div class="stats-grid max-w-3xl mx-auto">
                        <div class="stat-item">
                            <span class="stat-value" id="db-stat-photos"><i
                                    class="fa-solid fa-spinner fa-spin text-gray-300 text-sm"></i></span>
                            <span class="stat-label">Ảnh đã đăng</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-value" id="db-stat-vehicles"><i
                                    class="fa-solid fa-spinner fa-spin text-gray-300 text-sm"></i></span>
                            <span class="stat-label">Xe khác nhau</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-value" id="db-stat-routes"><i
                                    class="fa-solid fa-spinner fa-spin text-gray-300 text-sm"></i></span>
                            <span class="stat-label">Tuyến khác nhau</span>
                        </div>
                    </div>
                </div>
            </div>

            <div id="detail" class="view-section">
                <div
                    class="text-xs text-gray-500 mb-4 bg-white px-3 py-2 border border-vbs-border rounded-md shadow-sm inline-flex items-center gap-2">
                    <span onclick="app.views.switch('home')"
                        class="cursor-pointer hover:text-black font-medium transition-colors">Trang chủ</span>
                    <i class="fa-solid fa-chevron-right text-[10px]"></i>
                    <span id="crumb-model" class="font-bold text-black">...</span>
                </div>

                <div class="flex flex-col lg:flex-row gap-6">
                    <div class="w-full lg:w-2/3">
                        <div class="mb-4">
                            <h2 id="detail-title" class="text-2xl font-bold uppercase text-black tracking-tight">...
                            </h2>
                        </div>

                        <div class="bg-white p-1.5 border border-vbs-border shadow-sm mb-6 rounded-lg">
                            <img id="detail-img" src="" class="w-full h-auto block rounded-md">
                            <div
                                class="bg-gray-50 px-3 py-2 mt-1.5 flex justify-between items-center text-xs text-gray-600 border border-gray-100 rounded-md">
                                <div id="detail-copyright">...</div>
                                <button onclick="app.views.loadContact()"
                                    class="text-gray-400 hover:text-red-600 font-bold flex items-center gap-1 transition">
                                    <i class="fa-solid fa-headset"></i> Liên hệ hỗ trợ
                                </button>
                            </div>
                        </div>

                        <!-- BOX LÝ DO TỪ CHỐI (MẶC ĐỊNH ẨN) -->
                        <div id="denial-reason-box"
                            class="hidden bg-red-50 p-4 rounded-md border border-red-200 mt-4 mb-6 shadow-sm">
                            <div class="flex items-center gap-2 text-red-700 font-bold text-sm mb-1">
                                <i class="fa-solid fa-circle-exclamation text-lg"></i>
                                <span>Lý do từ chối:</span>
                            </div>
                            <div id="denial-reason-text" class="text-red-800 text-sm ml-6 mb-3"></div>
                            <hr class="border-red-200 my-2">
                            <p class="text-xs text-red-600 ml-6">
                                Vui lòng tham khảo <a
                                    href="https://github.com/hoyuuna/VNBUSARCHIVE/blob/main/Requirements.md"
                                    target="_blank" class="font-bold underline hover:text-red-800">yêu cầu</a> vào lần
                                tới hoặc bấm vào <a href="/contact"
                                    class="font-bold underline hover:text-red-800">đây</a> nếu bạn nghĩ đây là một sai
                                lầm.
                            </p>
                        </div>

                        <div class="bg-white mb-6 relative rounded-lg border border-vbs-border p-4 shadow-sm">
                            <div class="absolute top-0 right-0 m-4 flex gap-2 z-10">
                                <button id="btn-toggle-edit" onclick="app.edit.toggleInlineEdit()"
                                    class="text-xs text-black hover:bg-gray-100 bg-white px-3 py-1.5 border border-gray-200 rounded-md transition shadow-sm font-medium">
                                    <i class="fa-solid fa-pen-to-square mr-1"></i> <span id="btn-edit-label">Sửa thông
                                        tin</span>
                                </button>
                            </div>

                            <div id="edit-mode-notice"
                                class="hidden bg-amber-50 text-amber-800 text-xs p-3 border border-amber-200 rounded-md mb-4">
                                <i class="fa-solid fa-triangle-exclamation mr-1"></i>
                                <span id="edit-notice-text">Bạn đang ở chế độ chỉnh sửa. Thay đổi sẽ được gửi yêu cầu
                                    duyệt.</span>
                            </div>

                            <form id="inline-edit-form">
                                <table class="info-table">
                                    <tr>
                                        <td class="label">Biển kiểm soát</td>
                                        <td class="value-cell"><input type="text" id="info-plate"
                                                class="info-input clickable-search" readonly></td>
                                    </tr>
                                    <tr>
                                        <td class="label">Ngày chụp</td>
                                        <td class="value-cell"><input type="date" id="info-date" class="info-input"
                                                readonly></td>
                                    </tr>
                                    <tr>
                                        <td class="label">Đơn vị vận hành</td>
                                        <td class="value-cell" x-data>
                                            <div class="relative w-full h-full">
                                                <input type="text" id="info-operator"
                                                    class="info-input clickable-search" readonly autocomplete="off"
                                                    x-on:input.debounce.300ms="app.utils.triggerSuggestion('info-operator', 'info-operator-suggestions', $el.value, 'operator')">
                                                <div id="info-operator-suggestions" class="suggestion-box"></div>
                                            </div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td class="label">Loại xe</td>
                                        <td class="value-cell">
                                            <select id="info-type" class="info-input appearance-none" disabled>
                                                <option value="coach">Xe khách</option>
                                                <option value="bus">Xe buýt</option>
                                            </select>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td class="label">Tuyến</td>
                                        <td class="value-cell" x-data>
                                            <div class="relative w-full h-full">
                                                <input type="text" id="info-route" autocomplete="off"
                                                    class="info-input clickable-search" readonly
                                                    onfocus="if(!this.readOnly) app.utils.triggerRouteSuggestion('info-route', 'info-route-suggestions', this.value)"
                                                    oninput="app.utils.triggerRouteSuggestion('info-route', 'info-route-suggestions', this.value)">
                                                <div id="info-route-suggestions" class="suggestion-box"></div>
                                            </div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td class="label">Dòng xe (Model)</td>
                                        <td class="value-cell" x-data>
                                            <div class="relative w-full h-full">
                                                <input type="text" id="info-model" class="info-input clickable-search"
                                                    readonly autocomplete="off"
                                                    x-on:input.debounce.300ms="app.utils.triggerSuggestion('info-model', 'info-model-suggestions', $el.value)">
                                                <div id="info-model-suggestions" class="suggestion-box"></div>
                                            </div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td class="label">Vị trí chụp</td>
                                        <td class="value-cell">
                                            <input type="text" id="info-location" class="info-input" readonly>
                                            <div id="detail-map" class="border-t border-gray-200"></div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td class="label">Ghi chú ảnh</td>
                                        <td class="value-cell">
                                            <textarea id="info-note" rows="3"
                                                class="info-input w-full resize-y min-h-[40px] block"
                                                readonly></textarea>
                                        </td>
                                    </tr>
                                </table>
                                <div id="edit-actions"
                                    class="hidden p-3 text-right bg-gray-50 border-t border-gray-200 rounded-b-md -mx-4 -mb-4 mt-4">
                                    <button type="button" onclick="app.edit.cancel()"
                                        class="text-xs text-gray-500 mr-3 hover:text-black font-medium">Hủy</button>
                                    <button type="submit" id="btn-save-inline"
                                        class="bg-black text-white text-xs font-bold px-4 py-2 rounded-md hover:bg-gray-800 transition">Gửi
                                        yêu cầu</button>
                                </div>
                            </form>
                        </div>

                    <div class="mb-6">
                        <h3 class="text-sm font-bold uppercase text-black border-b border-gray-200 pb-2 mb-3 tracking-wide">LỊCH SỬ HOẠT ĐỘNG</h3>
                        <div class="bg-white border border-vbs-border rounded-lg overflow-hidden shadow-sm">
                            <table class="history-table">
                                <thead>
                                    <tr><th>BKS</th><th>Đơn vị</th><th>Tuyến</th><th>Ghi chú</th></tr>
                                </thead>
                                <tbody id="history-list"></tbody>
                            </table>
                        </div>

                        <div id="history-edit-ui" class="hidden mt-4 bg-amber-50 p-4 border border-amber-200 rounded-lg">
                            <h4 class="font-bold text-sm mb-2 text-amber-900">Chỉnh sửa lịch sử (Mới nhất bên dưới)</h4>
                            <p class="text-[10px] text-amber-700 mb-3">Kéo thả để sắp xếp lại. Thay đổi chỉ được lưu khi bấm "Lưu thay đổi". Để sửa một mục đã có, hãy bấm Xóa nó đi và Thêm lại.</p>
                            <ul id="sortable-history" class="space-y-2 mb-4"></ul>
                            <div class="flex gap-2 border-t border-amber-200 pt-3 flex-wrap">
                                <input type="text" id="hist-new-plate" placeholder="BKS" class="border border-amber-200 p-2 text-xs w-[18%] rounded bg-white">
                                <input type="text" id="hist-new-op" placeholder="Đơn vị" class="border border-amber-200 p-2 text-xs w-[22%] rounded bg-white">
                                <input type="text" id="hist-new-route" placeholder="Tuyến" class="border border-amber-200 p-2 text-xs w-[18%] rounded bg-white">
                                <input type="date" id="hist-new-date" class="border border-amber-200 p-2 text-xs w-[22%] rounded bg-white text-gray-600" title="Ngày áp dụng">
                                <button id="btn-hist-add" onclick="app.vehicle.addHistoryItem('')" class="bg-green-600 text-white px-3 py-1 text-xs rounded font-bold hover:bg-green-700 transition flex-1">Thêm</button>
                            </div>
                            <div class="mt-4 pt-3 border-t border-amber-200 flex justify-end gap-3">
                                <button onclick="app.vehicle.toggleEditHistory('')" class="text-xs text-gray-500 hover:text-black font-medium">Hủy bỏ</button>
                                <button onclick="app.vehicle.saveHistory()" class="bg-black text-white px-4 py-2 text-xs font-bold rounded-md hover:bg-gray-800 transition">Lưu thay đổi / Gửi yêu cầu</button>
                            </div>
                        </div>
                        <button id="btn-edit-history" onclick="app.vehicle.toggleEditHistory('')" class="mt-3 text-xs text-gray-600 hover:text-black font-medium flex items-center gap-1">
                            <i class="fa-solid fa-clock-rotate-left"></i> Cập nhật/Sắp xếp lịch sử
                        </button>
                    </div>
                    </div>

                    <div class="w-full lg:w-1/3 space-y-4">
                        <div class="bg-white border border-vbs-border shadow-sm rounded-lg overflow-hidden">
                            <div class="bg-gray-50 px-4 py-3 border-b border-vbs-border font-bold text-sm text-black">
                                Thông tin</div>
                            <table class="data-table">
                                <tr>
                                    <td class="label">Người đăng</td>
                                    <td class="value cursor-pointer hover:underline" id="stat-uploader">...</td>
                                </tr>
                                <tr>
                                    <td class="label">Ngày đăng</td>
                                    <td class="value" id="stat-date">...</td>
                                </tr>
                                <tr>
                                    <td class="label">Lượt xem</td>
                                    <td class="value" id="stat-views">0</td>
                                </tr>
                                <tr>
                                    <td class="label">Lượt thích</td>
                                    <td class="value" id="stat-likes">0</td>
                                </tr>
                            </table>
                            <div class="p-4 text-center bg-gray-50 border-t border-vbs-border flex flex-col gap-2">
                                <button id="btn-like" onclick="app.utils.handleLike()"
                                    class="w-full bg-black text-white py-2.5 text-sm font-bold rounded-md hover:bg-gray-800 transition shadow-sm">
                                    <i class="fa-regular fa-thumbs-up mr-1"></i> Thích ảnh này
                                </button>
                                <button id="btn-request-delete" onclick="app.photo.requestDelete()"
                                    class="w-full border border-red-500 text-red-600 py-2.5 text-sm font-bold rounded-md hover:bg-red-50 transition shadow-sm hidden">
                                    <i class="fa-solid fa-trash-can mr-1"></i> Yêu cầu xóa ảnh
                                </button>
                            </div>
                        </div>

                        <div class="bg-white border border-vbs-border shadow-sm rounded-lg overflow-hidden">
                            <div class="bg-gray-50 px-4 py-3 border-b border-vbs-border font-bold text-sm text-black">
                                Thông số kỹ thuật</div>
                            <table class="info-table mb-0 border-none rounded-none">
                                <tr>
                                    <td class="label bg-white border-b border-gray-100">Thiết bị</td>
                                    <td class="value-cell border-b border-gray-100"><input type="text" id="info-camera"
                                            class="info-input clickable-search" readonly></td>
                                </tr>
                                <tr>
                                    <td class="label bg-white border-none">Thông số</td>
                                    <td class="value-cell border-none"><input type="text" id="info-exif-params"
                                            class="info-input" readonly></td>
                                </tr>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            <div id="contact" class="view-section">
                <div class="max-w-3xl mx-auto">
                    <div
                        class="text-xs text-gray-500 mb-4 bg-white px-3 py-2 border border-vbs-border rounded-md shadow-sm inline-flex items-center gap-2">
                        <span onclick="app.views.switch('home')"
                            class="cursor-pointer hover:text-black font-medium transition-colors">Trang chủ</span>
                        <i class="fa-solid fa-chevron-right text-[10px]"></i>
                        <span class="font-bold text-black">Liên hệ hỗ trợ</span>
                    </div>

                    <div
                        class="bg-white border border-vbs-border rounded-lg shadow-sm overflow-hidden p-8 flex flex-col items-center justify-center min-h-[500px] text-center">
                        <!-- Icon trang trí -->
                        <div
                            class="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center text-4xl mb-5 border border-blue-100 shadow-sm">
                            <i class="fa-solid fa-headset"></i>
                        </div>

                        <h2 class="text-2xl font-bold text-black mb-3 uppercase tracking-tight">Hỗ trợ trực tuyến</h2>

                        <p class="text-sm text-gray-600 mb-8 max-w-md leading-relaxed">
                            Để hỗ trợ bạn nhanh chóng và hiệu quả hơn, VNBUSARCHIVE đã chuyển sang hệ thống <b>Live Chat
                                (Trò chuyện trực tiếp)</b>. <br><br>
                            Vui lòng sử dụng biểu tượng tin nhắn ở <b class="text-black">góc dưới cùng bên phải màn
                                hình</b> hoặc bấm vào nút dưới đây để kết nối trực tiếp với Admin!
                        </p>

                        <!-- Nút thông báo chuyển sang dùng Widget Intergram -->
                        <button
                            onclick="alert('Vui lòng bấm vào biểu tượng chat màu xanh ở góc dưới cùng bên phải màn hình để bắt đầu nhé!');"
                            class="bg-black text-white px-8 py-3.5 rounded-md font-bold text-sm hover:bg-gray-800 transition shadow-md flex items-center gap-2 uppercase tracking-wide">
                            <i class="fa-solid fa-comment-dots text-lg"></i> Bắt đầu trò chuyện ngay
                        </button>

                        <p class="text-[11px] text-gray-400 mt-6 italic">
                            Thời gian phản hồi dự kiến: Vài giờ (Trong giờ hành chính).
                        </p>
                    </div>
                </div>
            </div>

            <div id="upload" class="view-section">
                <div class="max-w-3xl mx-auto bg-white border border-vbs-border p-8 rounded-lg shadow-sm">
                    <h2
                        class="text-2xl font-bold font-logo mb-6 border-b border-gray-200 pb-4 uppercase tracking-tight">
                        Đăng tải ảnh</h2>

                    <div class="bg-blue-50 p-5 mb-8 text-xs text-blue-900 border border-blue-100 rounded-md">
                        <h3 class="font-bold mb-2 text-sm"><i class="fa-solid fa-circle-info mr-1"></i> QUY ĐỊNH UPLOAD
                        </h3>
                        <ul class="list-disc pl-5 space-y-1.5 mt-2 text-blue-800">
                            <li><strong>Đúng chủ đề:</strong> Chỉ chấp nhận ảnh xe buýt hoạt động tại Việt Nam.</li>
                            <li><strong>Đúng chủ thể:</strong> Xe buýt phải là đối tượng chính, không bị che khuất
                                nghiêm trọng.</li>
                            <li><strong>Tôn trọng quyền riêng tư:</strong> Xin phép nếu ảnh có người xuất hiện rõ mặt.
                            </li>
                            <li><strong>Ảnh gốc:</strong> Chỉ đăng ảnh do chính bạn chụp.</li>
                            <li><strong>Không watermark:</strong> Hệ thống sẽ tự động đóng dấu bản quyền.</li>
                            <li><strong>Chất lượng ảnh:</strong> Ảnh rõ nét, không upscale AI.</li>
                            <li><strong>Tỉ lệ ảnh:</strong> Bắt buộc 16:9, 3:2 hoặc 4:3 (Ngang).</li>
                            <li><strong>Metadata:</strong> Ảnh bắt buộc phải chứa thông tin EXIF.</li>
                        </ul>
                        <div class="mt-4 text-right">
                            <a href="https://github.com/hoyuuna/VNBUSARCHIVE/blob/main/Requirements.md" target="_blank"
                                class="inline-flex items-center gap-1.5 bg-blue-600 text-white px-3 py-1.5 rounded-md font-bold hover:bg-blue-700 transition shadow-sm text-[11px] uppercase tracking-wide">
                                <i class="fa-solid fa-arrow-up-right-from-square"></i> Xem chi tiết yêu cầu
                            </a>
                        </div>
                    </div>

                    <form id="upload-form" class="space-y-6">
                        <div class="bg-gray-50 border border-gray-200 p-5 rounded-md">
                            <label class="block font-bold text-sm mb-3 text-black">1. Chọn tệp <span
                                    class="text-red-500">*</span></label>
                            <input type="file" id="up-file" accept="image/jpeg"
                                class="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-bold file:bg-black file:text-white hover:file:bg-gray-800 transition cursor-pointer"
                                required />

                            <div id="preview-box" class="hidden mt-6">
                                <p class="text-xs font-bold mb-2 text-gray-600">Xem trước (Đã đóng dấu bản quyền):</p>
                                <div id="preview-container"
                                    class="relative w-full border border-gray-300 shadow-sm overflow-hidden no-select bg-gray-200 rounded-md">
                                    <img id="preview-img" class="w-full h-auto block pointer-events-none"
                                        style="max-height: 80vh; object-fit: contain;">
                                    <div id="preview-footer-bar"
                                        class="absolute bottom-0 left-0 w-full bg-black/60 backdrop-blur-md z-10 pointer-events-none border-t border-white/10">
                                        <span class="footer-text-left">VNBUSARCHIVE</span>
                                        <span id="preview-footer-copy" class="footer-text-right"></span>
                                    </div>
                                    <div id="draggable-watermark" class="wm-draggable hidden">
                                        &copy; <span id="wm-username">Username</span>
                                    </div>
                                </div>

                                <div class="flex justify-between items-start mt-3">
                                    <div>
                                        <div class="flex flex-wrap items-center gap-4 mb-1">
                                            <div class="flex items-center gap-2">
                                                <input type="checkbox" id="chk-wm-black"
                                                    onchange="app.upload.toggleColor(this.checked)"
                                                    class="w-4 h-4 cursor-pointer rounded border-gray-300 text-black focus:ring-black">
                                                <label for="chk-wm-black"
                                                    class="text-xs font-bold select-none cursor-pointer text-gray-700">Watermark
                                                    màu đen</label>
                                            </div>
                                            <!-- Nút thêm vùng làm mờ -->
                                            <button type="button" id="btn-add-blur" onclick="app.upload.addBlurPanel()"
                                                class="text-[11px] bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 px-2 py-1 rounded shadow-sm font-bold transition">
                                                <i class="fa-solid fa-droplet-slash mr-1"></i> Che vật thể (0/3)
                                            </button>
                                        </div>
                                        <p class="text-[10px] text-gray-500 italic mt-1">* Nhấn vào chữ <b>&copy;
                                                Tên</b> hoặc <b>Khung làm mờ</b> để kéo thả vị trí. Ở góc dưới phải
                                            khung làm mờ có thể kéo để đổi kích thước.</p>
                                    </div>
                                    <button type="button" onclick="app.upload.removeImage()"
                                        class="text-red-600 text-xs hover:text-red-800 font-bold flex items-center gap-1 transition shrink-0">
                                        <i class="fa-solid fa-trash"></i> Xóa ảnh
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div>
                            <div class="flex items-center gap-2 mb-3">
                                <label class="block font-bold text-sm text-black">2. Thông tin xe</label>
                                <button type="button" onclick="app.ui.showUploadInfo()"
                                    class="text-gray-400 hover:text-black transition"><i
                                        class="fa-solid fa-circle-info"></i></button>
                            </div>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div x-data>
                                    <label class="text-xs text-gray-500 font-bold block mb-1.5 uppercase">Biển kiểm soát
                                        <span class="text-red-500">*</span></label>
                                    <input type="text" id="up-plate"
                                        x-on:input.debounce.500ms="app.upload.checkPlate($el.value)"
                                        placeholder="VD: 51B12345"
                                        class="w-full border border-gray-300 p-2.5 text-sm uppercase rounded-md focus:ring-2 focus:ring-black focus:border-transparent outline-none transition"
                                        required>
                                    <p id="plate-msg" class="text-xs mt-1"></p>
                                </div>
                                <div>
                                    <label class="text-xs text-gray-500 font-bold block mb-1.5 uppercase">Ngày chụp
                                        <span class="text-red-500">*</span></label>
                                    <input type="date" id="up-date"
                                        class="w-full border border-gray-300 p-2.5 text-sm rounded-md bg-gray-100 text-gray-500 pointer-events-none outline-none transition"
                                        readonly required>
                                </div>
                                <div x-data>
                                    <label class="text-xs text-gray-500 font-bold block mb-1.5 uppercase">Đơn vị vận
                                        hành <span class="text-red-500">*</span></label>
                                    <div class="relative w-full">
                                        <input type="text" id="up-operator"
                                            class="w-full border border-gray-300 p-2.5 text-sm rounded-md focus:ring-2 focus:ring-black focus:border-transparent outline-none transition"
                                            required autocomplete="off"
                                            x-on:input.debounce.300ms="app.utils.triggerSuggestion('up-operator', 'up-operator-suggestions', $el.value, 'operator')">
                                        <div id="up-operator-suggestions" class="suggestion-box"></div>
                                    </div>
                                </div>
                                <!-- ẨN LOẠI XE -->
                                <div class="hidden" x-data>
                                    <label class="text-xs text-gray-500 font-bold block mb-1.5 uppercase">Loại xe <span
                                            class="text-red-500">*</span></label>
                                    <select id="up-type"
                                        class="w-full border border-gray-300 p-2.5 text-sm bg-white rounded-md outline-none">
                                        <option value="bus" selected>Xe buýt</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="text-xs text-gray-500 font-bold block mb-1.5 uppercase"
                                        id="lbl-route">Số tuyến<span class="text-red-500">*</span></label>
                                    <div class="relative w-full">
                                        <input type="text" id="up-route" autocomplete="off"
                                            onfocus="app.utils.triggerRouteSuggestion('up-route', 'up-route-suggestions', this.value)"
                                            oninput="app.utils.triggerRouteSuggestion('up-route', 'up-route-suggestions', this.value)"
                                            class="w-full border border-gray-300 p-2.5 text-sm rounded-md focus:ring-2 focus:ring-black focus:border-transparent outline-none transition">
                                        <div id="up-route-suggestions" class="suggestion-box"></div>
                                    </div>
                                </div>
                                <div x-data>
                                    <label class="text-xs text-gray-500 font-bold block mb-1.5 uppercase">Dòng xe
                                        (Model) <span class="text-red-500">*</span></label>
                                    <div class="relative w-full">
                                        <input type="text" id="up-model" placeholder="VD: Thaco Mobihome"
                                            class="w-full border border-gray-300 p-2.5 text-sm rounded-md focus:ring-2 focus:ring-black focus:border-transparent outline-none transition"
                                            autocomplete="off"
                                            x-on:input.debounce.300ms="app.utils.triggerSuggestion('up-model', 'up-model-suggestions', $el.value, 'model'); app.upload.checkModelWarning && app.upload.checkModelWarning()">
                                        <div id="up-model-suggestions" class="suggestion-box"></div>
                                    </div>
                                    <p id="model-warning-msg" class="hidden text-[11px] mt-1 text-red-600 font-bold"><i class="fa-solid fa-triangle-exclamation"></i> TỪ TỪ ĐÃ! Bạn chắc chắc đây là hai xe khác nhau không? Có thể nó chỉ đổi tuyến/đơn vị vận hành.</p>
                                </div>
                                <div>
                                    <label class="text-xs text-gray-500 font-bold block mb-1.5 uppercase">Vị trí chụp
                                        <span class="text-red-500">*</span></label>
                                    <input type="text" id="up-location"
                                        class="w-full border border-gray-300 p-2.5 text-sm rounded-md focus:ring-2 focus:ring-black focus:border-transparent outline-none transition">
                                    <div id="upload-map" class="mt-2 border border-gray-300 rounded-md"></div>
                                </div>
                                <div class="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div>
                                        <label class="text-xs text-gray-500 font-bold block mb-1.5 uppercase">Thiết bị
                                            <span class="text-red-500">*</span></label>
                                        <input type="text" id="up-camera"
                                            class="w-full border border-gray-300 p-2.5 text-sm bg-gray-100 rounded-md text-gray-600"
                                            readonly>
                                    </div>
                                    <div>
                                        <label class="text-xs text-gray-500 font-bold block mb-1.5 uppercase">Thông số
                                            <span class="text-red-500">*</span></label>
                                        <input type="text" id="up-exif-params"
                                            class="w-full border border-gray-300 p-2.5 text-sm bg-gray-100 rounded-md text-gray-600"
                                            readonly>
                                    </div>
                                </div>
                                <div class="md:col-span-2">
                                    <label class="text-xs text-gray-500 font-bold block mb-1.5 uppercase">Ghi chú
                                        ảnh</label>
                                    <textarea id="up-note" rows="2"
                                        class="w-full border border-gray-300 p-2.5 text-sm rounded-md focus:ring-2 focus:ring-black focus:border-transparent outline-none transition"></textarea>
                                </div>
                            </div>
                            <div id="locked-msg"
                                class="hidden mt-4 p-3 bg-amber-50 text-amber-800 text-xs border border-amber-200 rounded-md">
                                <i class="fa-solid fa-lock mr-1"></i> Xe này đã có dữ liệu. Thông tin cơ bản đã được
                                khóa.
                            </div>
                        </div>

                        <div class="g-recaptcha" data-sitekey="6Le3y0AsAAAAAF22gIHpJK3OEDqTabRV3afqyYTp"></div>

                        <div class="pt-6 border-t border-gray-200">
                            <button type="submit" id="btn-submit"
                                class="bg-black text-white px-8 py-3 font-bold uppercase text-sm rounded-md hover:bg-gray-800 transition w-full md:w-auto shadow-sm">Gửi
                                ảnh</button>
                        </div>
                    </form>
                </div>
            </div>

            <div id="admin" class="view-section">
                <h2 class="text-2xl font-bold font-logo mb-6 border-b border-gray-200 pb-4 uppercase tracking-tight">
                    Quản trị hệ thống</h2>

                <div class="flex gap-3 mb-6 overflow-x-auto pb-2">
                    <button onclick="app.admin.loadTab('photos')" id="adm-tab-photos"
                        class="px-5 py-2 bg-black text-white font-bold rounded-md text-sm shadow-sm transition whitespace-nowrap">Duyệt
                        ảnh (<span id="count-photos">0</span>)</button>
                    <button onclick="app.admin.loadTab('requests')" id="adm-tab-requests"
                        class="px-5 py-2 bg-white border border-gray-300 text-gray-600 font-bold rounded-md text-sm hover:bg-gray-50 transition whitespace-nowrap">Duyệt
                        yêu cầu sửa (<span id="count-requests">0</span>)</button>
                    <button onclick="app.admin.loadTab('delete')" id="adm-tab-delete"
                        class="px-5 py-2 bg-white border border-gray-300 text-gray-600 font-bold rounded-md text-sm hover:bg-gray-50 transition whitespace-nowrap">Quản
                        lý Xóa (<span id="count-delete">0</span>)</button>
                </div>

                <div id="admin-content" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <p class="text-gray-500 italic p-4">Đang tải dữ liệu...</p>
                </div>
            </div>

            <div id="account" class="view-section">
                <div class="flex flex-col md:flex-row gap-6">
                    <div class="w-full md:w-1/4">
                        <div
                            class="bg-white border border-vbs-border shadow-sm p-6 text-center rounded-lg relative overflow-hidden">
                            <div
                                class="w-24 h-24 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center text-4xl text-gray-400 border border-gray-200 overflow-hidden relative group">
                                <i id="acc-avatar-icon" class="fa-solid fa-user"></i>
                                <img id="acc-avatar-img" src="" loading="lazy" decoding="async" class="hidden w-full h-full object-cover z-10">
                            </div>
                            <h2 id="acc-name" class="font-bold text-lg text-black mb-1">...</h2>
                            <p id="acc-email" class="text-sm text-gray-500 mb-2">...</p>

                            <button id="btn-report-profile" onclick="app.views.loadContact()"
                                class="hidden mx-auto text-[10px] text-red-500 hover:text-red-700 font-bold items-center gap-1 transition mb-4">
                                <i class="fa-solid fa-headset"></i> Liên hệ hỗ trợ
                            </button>

                            <div id="acc-private-controls" class="mt-4 pt-4 border-t border-gray-100 hidden">
                                <!-- NÚT & FORM CẬP NHẬT AVATAR -->
                                <button
                                    onclick="document.getElementById('change-avatar-form').classList.toggle('hidden')"
                                    class="w-full bg-white border border-gray-300 text-gray-700 py-2 text-xs font-bold rounded-md mb-3 hover:bg-gray-50 transition">Cập
                                    nhật Avatar</button>
                                <div id="change-avatar-form"
                                    class="hidden space-y-2 text-left mb-4 bg-gray-50 p-3 rounded-md border border-gray-200">
                                    <label class="text-[10px] font-bold uppercase text-gray-500 block mb-1">URL ảnh
                                        Avatar mới</label>
                                    <div class="flex gap-1">
                                        <input type="text" id="avatar-url-input" placeholder="Link .png / .jpg"
                                            class="w-full border border-gray-300 p-1.5 text-xs rounded bg-white">
                                        <button id="update-avatar-btn" onclick="app.auth.updateAvatar()"
                                            class="bg-black text-white px-2 py-1.5 text-xs font-bold rounded hover:bg-gray-800 transition"
                                            title="Lưu"><i class="fa-solid fa-check"></i></button>
                                        <button onclick="app.auth.resetAvatar()"
                                            class="bg-gray-200 text-gray-700 px-2 py-1.5 text-xs font-bold rounded hover:bg-gray-300 transition"
                                            title="Reset về mặc định"><i class="fa-solid fa-rotate-left"></i></button>
                                    </div>
                                    <p class="text-[9px] text-gray-400 mt-1 italic">Không hỗ trợ tải lên trực tiếp hoặc
                                        .gif</p>
                                </div>

                                <!-- NÚT & FORM ĐỔI USERNAME -->
                                <button
                                    onclick="document.getElementById('change-username-form').classList.toggle('hidden')"
                                    class="w-full bg-white border border-gray-300 text-gray-700 py-2 text-xs font-bold rounded-md mb-3 hover:bg-gray-50 transition">Đổi
                                    Username</button>
                                <div id="change-username-form"
                                    class="hidden space-y-2 text-left mb-4 bg-gray-50 p-3 rounded-md border border-gray-200">
                                    <label class="text-[10px] font-bold uppercase text-gray-500 block mb-1">Username
                                        mới</label>
                                    <div class="flex gap-1">
                                        <input type="text" id="new-username-input" placeholder="Nhập Username mới"
                                            maxlength="20"
                                            class="w-full border border-gray-300 p-1.5 text-xs rounded bg-white">
                                        <button onclick="app.auth.changeUsername()"
                                            class="bg-black text-white px-3 py-1.5 text-xs font-bold rounded hover:bg-gray-800 transition">Lưu</button>
                                    </div>
                                </div>

                                <button onclick="document.getElementById('change-pass-form').classList.toggle('hidden')"
                                    class="w-full bg-white border border-gray-300 text-gray-700 py-2 text-xs font-bold rounded-md mb-3 hover:bg-gray-50 transition">Đổi
                                    mật khẩu</button>

                                <form id="change-pass-form"
                                    class="hidden space-y-3 text-left mb-4 bg-gray-50 p-3 rounded-md border border-gray-200">
                                    <div>
                                        <label class="text-[10px] font-bold uppercase text-gray-500">Mật khẩu cũ</label>
                                        <input type="password" id="cp-old" autocomplete="current-password"
                                            class="w-full border border-gray-300 p-1.5 text-xs rounded bg-white">
                                    </div>
                                    <div>
                                        <label class="text-[10px] font-bold uppercase text-gray-500">Mật khẩu
                                            mới</label>
                                        <input type="password" id="cp-new" autocomplete="new-password"
                                            class="w-full border border-gray-300 p-1.5 text-xs rounded bg-white">
                                    </div>
                                    <button type="button" onclick="app.auth.changePassword()"
                                        class="w-full bg-black text-white py-1.5 text-xs font-bold rounded hover:bg-gray-800 transition">Lưu
                                        mật khẩu mới</button>
                                </form>

                                <button onclick="app.auth.showUUID()"
                                    class="w-full bg-white border border-gray-300 text-gray-700 py-2 text-xs font-bold rounded-md mb-3 hover:bg-gray-50 transition">Hiện
                                    UUID</button>

                                <div id="show-uuid-form"
                                    class="hidden space-y-2 text-left mb-4 bg-gray-50 p-3 rounded-md border border-gray-200">
                                    <label class="text-[10px] font-bold uppercase text-gray-500 block mb-1">Mã định danh
                                        (UUID)</label>
                                    <div class="flex gap-1">
                                        <input type="text" id="user-uuid-input" readonly
                                            class="w-full border border-gray-300 p-1.5 text-xs rounded bg-gray-100 text-gray-600 font-mono text-center cursor-not-allowed selection:bg-gray-300">
                                        <button onclick="app.auth.copyUUID()" id="btn-copy-uuid"
                                            class="bg-black text-white px-3 py-1.5 text-xs font-bold rounded hover:bg-gray-800 transition"
                                            title="Copy"><i class="fa-solid fa-copy"></i></button>
                                    </div>
                                    <p class="text-[9px] text-red-500 mt-1 italic font-bold">Lưu ý: Chỉ chia sẻ mã này
                                        cho Admin qua các kênh hỗ trợ chính thức.</p>
                                </div>

                                <button onclick="app.auth.logout()"
                                    class="w-full text-red-600 hover:bg-red-50 py-2 text-sm rounded-md border border-transparent hover:border-red-100 transition font-medium mt-2">Đăng
                                    xuất</button>
                            </div>
                        </div>
                    </div>
                    <div class="w-full md:w-3/4">
                        <div class="bg-white border border-vbs-border shadow-sm p-6 rounded-lg">
                            <h3 class="font-bold text-lg border-b border-gray-200 pb-3 mb-4 tracking-tight uppercase text-gray-800"
                                id="profile-stats-title">THỐNG KÊ HOẠT ĐỘNG</h3>
                            <div class="stats-grid">
                                <div class="stat-item">
                                    <span class="stat-value" id="my-stat-photos">0</span>
                                    <span class="stat-label">Ảnh đã đăng</span>
                                </div>
                                <div class="stat-item">
                                    <span class="stat-value" id="my-stat-views">0</span>
                                    <span class="stat-label">Tổng lượt xem</span>
                                </div>
                                <div class="stat-item">
                                    <span class="stat-value" id="my-stat-likes">0</span>
                                    <span class="stat-label">Tổng lượt thích</span>
                                </div>
                            </div>

                            <h4 class="font-bold text-sm uppercase mt-10 mb-3 text-gray-800" id="profile-photos-title">
                                Ảnh của bạn</h4>
                            <div id="my-photos-grid" class="profile-photo-grid">
                                <p class="text-xs text-gray-500">Đang tải...</p>
                            </div>

                            <div id="acc-liked-section" class="hidden">
                                <h4 class="font-bold text-sm uppercase mt-10 mb-3 text-gray-800">Ảnh đã thích</h4>
                                <div id="liked-photos-grid" class="profile-photo-grid">
                                    <p class="text-xs text-gray-500">Đang tải...</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div id="vehicle" class="view-section">
                <!-- Sẽ được render bằng JavaScript -->
            </div>

        </main>

        <div class="max-w-7xl mx-auto px-4 pb-8 mt-12">
            <footer
                class="bg-white/80 backdrop-blur-md border border-gray-200 shadow-island rounded-2xl p-5 md:p-6 flex flex-col md:flex-row justify-between items-center transition-all duration-300">
                <!-- Cụm Logo và Bản quyền -->
                <div class="flex flex-col items-center md:items-start gap-1">
                    <div class="flex items-center gap-2">
                        <img src="https://wsrv.nl/?url=https://files.catbox.moe/crxvn6.png&we" alt="VNBUSARCHIVE Logo"
                            class="h-8 md:h-10 w-auto object-contain" loading="lazy" decoding="async">
                        <span class="font-extrabold italic text-lg md:text-xl tracking-wider text-black"
                            style="font-family: 'Montserrat', sans-serif;">VNBUSARCHIVE</span>
                    </div>
                    <p class="text-[10px] md:text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">&copy; 2026
                        VNBUSARCHIVE</p>
                </div>

                <!-- Cụm Mạng xã hội -->
                <div class="flex gap-3 mt-5 md:mt-0">
                    <a href="https://facebook.com/vnbusarchive/" target="_blank"
                        class="flex items-center gap-2 px-4 py-2 rounded-full bg-gray-50 text-gray-600 border border-gray-200 hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2] transition-all shadow-sm font-bold text-xs md:text-sm"
                        title="Facebook">
                        <i class="fa-brands fa-facebook text-base"></i> Facebook
                    </a>
                    <a href="https://discord.com/invite/BNWyqbuvwq" target="_blank"
                        class="flex items-center gap-2 px-4 py-2 rounded-full bg-gray-50 text-gray-600 border border-gray-200 hover:bg-[#5865F2] hover:text-white hover:border-[#5865F2] transition-all shadow-sm font-bold text-xs md:text-sm"
                        title="Discord Server">
                        <i class="fa-brands fa-discord text-base"></i> Discord
                    </a>
                </div>
            </footer>
        </div>
    </div> <!-- ĐÓNG APP CONTAINER -->
    <script>
        const SUPABASE_URL = 'https://odhbctmncpvftxhqgfri.supabase.co';
        const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9kaGJjdG1uY3B2ZnR4aHFnZnJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc0MjgzNTIsImV4cCI6MjA4MzAwNDM1Mn0.MW9wwTy8mHfllPit-Ed1qOA8wStNTkwjTFrNR-NWmmU';

        const DEFAULT_AVATAR = 'https://wsrv.nl/?url=https://files.catbox.moe/zzh1q1.png&we';

        window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

        const app = {
            user: null,
            role: 'user',
            rawFile: null,
            wmState: { x: 0.5, y: 0.5, color: 'white' },
            vehicleLocked: false,
            currentPlate: null,
            currentPhoto: null,
            currentVehicle: null,
            adminTab: 'photos',
            loadedCount: 0,
            uploadMap: null,
            uploadMarker: null,
            detailMap: null,
            detailMarker: null,
            currentExif: { camera: 'N/A', params: 'N/A' },
            searchTimeout: null,
            currentFilter: 'all',
            alertCallback: null,
            alertCancelCallback: null,
            isReinitializing: false,
            draggableInitialized: false,
            suggestionTimeouts: {},
            suggestionControllers: {},
            currentSearchResults: [],
            activeAnnouncements: [],
            topUploaders: {},
            newsboard: {
                data: [],
                activeIndex: 0,
                init: async () => {
                    try {
                        // Fetch latest announcements from Discord via Vercel function
                        const res = await fetch('/api/news');
                        if (!res.ok) throw new Error("Không thể tải bảng tin");
                        const data = await res.json();

                        if (Array.isArray(data) && data.length > 0) {
                            app.newsboard.data = data.sort((a, b) => b.id.localeCompare(a.id));
                            app.newsboard.renderSidebar();
                            app.newsboard.renderContent(0);

                            if (app.currentViewMode === 'home') {
                                app.newsboard.checkAndShow();
                            }
                        }
                    } catch (e) {
                        console.log("Newsboard Error:", e);
                    }
                },
                renderSidebar: () => {
                    const toc = document.getElementById('newsboard-toc');
                    toc.innerHTML = app.newsboard.data.map((item, index) => `
                        <div class="news-card p-3 rounded-lg cursor-pointer mb-2 ${index === app.newsboard.activeIndex ? 'active' : ''}" onclick="app.newsboard.renderContent(${index})">
                            <div class="text-[10px] text-gray-400 font-bold uppercase mb-1">${item.date || 'Hôm nay'}</div>
                            <div class="text-sm font-bold text-gray-800 line-clamp-2 leading-snug">${item.title || 'Thông báo hệ thống'}</div>
                            <div class="text-xs text-gray-500 mt-1 line-clamp-1">${item.summary || 'Nhấn để xem chi tiết...'}</div>
                        </div>
                    `).join('');
                },
                renderContent: (index) => {
                    app.newsboard.activeIndex = index;
                    const item = app.newsboard.data[index];

                    document.getElementById('news-date').innerText = item.date || 'Hôm nay';
                    document.getElementById('news-title').innerText = item.title || 'Thông báo';

                    const contentHtml = marked.parse(item.content || '');
                    // SỬ DỤNG DOMPURIFY Ở ĐÂY CHO MARKDOWN
                    document.getElementById('news-body').innerHTML = DOMPurify.sanitize(contentHtml);

                    app.newsboard.renderSidebar();

                    const contentArea = document.querySelector('#newsboard-modal .overflow-y-auto');
                    if (contentArea) contentArea.scrollTop = 0;
                },
                checkAndShow: () => {
                    if (app.currentViewMode !== 'home' || !app.newsboard.data || app.newsboard.data.length === 0) {
                        return;
                    }

                    let lastSeen = null;
                    try {
                        lastSeen = localStorage.getItem('vnbus_news_last_seen');
                    } catch (err) {
                        console.warn("Trình duyệt chặn localStorage");
                    }

                    const today = new Date().toDateString();

                    if (lastSeen !== today) {
                        setTimeout(() => {
                            app.newsboard.open();
                            try {
                                localStorage.setItem('vnbus_news_last_seen', today);
                            } catch (err) { }
                        }, 500);
                    }
                },
                open: () => {
                    const modal = document.getElementById('newsboard-modal');
                    const content = document.getElementById('newsboard-content');
                    modal.classList.remove('hidden');
                    app.ui.lockScroll();

                    setTimeout(() => {
                        content.classList.remove('opacity-0', 'scale-95');
                        content.classList.add('opacity-100', 'scale-100');
                    }, 10);

                    document.getElementById('notification-dropdown').classList.remove('active');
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

            photo: {
                requestDelete: async () => {
                    if (!app.user || !app.currentPhoto) return;
                    const p = app.currentPhoto;
                    const isPendingOrDenied = (p.status === 'pending' || p.status === 'denied');

                    if (isPendingOrDenied) {
                        app.ui.showAlert(
                            "Bạn có chắc chắn muốn xóa ảnh này? Hành động này không thể hoàn tác.",
                            async () => {
                                try {
                                    await window.sb.from('photos').delete().eq('id', p.id);
                                    await app.vehicle.cleanupVehicle(p.license_plate);
                                    app.ui.showAlert("Ảnh đã được xóa thành công.", () => app.views.loadHome());
                                } catch (err) { app.ui.showAlert("Lỗi khi xóa ảnh: " + err.message); }
                            },
                            () => { console.log("Hủy xóa"); },
                            { countdown: true, btnOkText: "Xóa ảnh", btnCancelText: "Hủy bỏ", title: "Xác nhận xóa" }
                        );
                    } else {
                        app.ui.showPrompt("Vui lòng nhập lý do xóa ảnh này (Bắt buộc):", "", async (reason) => {
                            try {
                                const { error } = await window.sb.from('edit_requests').insert({
                                    requester_id: app.user.id,
                                    license_plate: p.license_plate,
                                    new_data: { request_type: 'delete_photo', photo_id: p.id, reason: reason },
                                    status: 'pending'
                                });
                                if (error) throw error;
                                app.ui.showAlert("Yêu cầu xóa ảnh đã được gửi và đang chờ Admin duyệt.");
                            } catch (err) { app.ui.showAlert("Lỗi: " + err.message); }
                        });
                    }
                }
            },

            init: async () => {
                // Tắt màn hình loading và hiển thị app
                setTimeout(() => {
                    document.getElementById('loading-screen').style.display = 'none';
                    const appContainer = document.getElementById('app-container');
                    appContainer.style.display = 'block';
                    setTimeout(() => appContainer.style.opacity = '1', 50);
                }, 1200);

                try {
                    const { data: { session } } = await window.sb.auth.getSession();
                    await app.setUser(session ? session.user : null);
                } catch (e) {
                    await app.setUser(null);
                }

                window.onpopstate = () => app.handleRoute();
                app.handleRoute();

                document.getElementById('up-file').addEventListener('change', app.upload.handleFileSelect);
                app.upload.initDraggable();

                document.getElementById('upload-form').addEventListener('submit', app.upload.submit);
                document.getElementById('inline-edit-form').addEventListener('submit', app.edit.submitInline);

                const fieldMap = {
                    'info-plate': 'plate',
                    'info-operator': 'operator',
                    'info-route': 'route',
                    'info-model': 'model',
                    'info-camera': 'camera'
                };

                Object.keys(fieldMap).forEach(id => {
                    const el = document.getElementById(id);
                    el.addEventListener('click', function () {
                        if (this.readOnly && this.value && this.value !== '---' && this.value !== 'N/A') {
                            // --- THAY ĐỔI LOGIC: Nếu là biển số thì chuyển đến trang xe ---
                            if (id === 'info-plate') {
                                window.location.href = `/vehicle/${encodeURIComponent(this.value)}`;
                            } else {
                                app.searchRedirect(this.value, fieldMap[id]);
                            }
                            // -----------------------------------------------------------------
                        }
                    });
                });

                document.getElementById('search-input').addEventListener('keypress', function (e) {
                    if (e.key === 'Enter') app.handleSearch();
                });

                document.getElementById('up-location').addEventListener('input', function () {
                    clearTimeout(app.searchTimeout);
                    app.searchTimeout = setTimeout(() => {
                        app.utils.geocodeAddress(this.value);
                    }, 1000);
                });

                document.addEventListener('click', function (e) {
                    const menu = document.getElementById('search-filter-menu');
                    const btn = document.getElementById('btn-filter-toggle');
                    if (!menu.contains(e.target) && !btn.contains(e.target)) {
                        menu.classList.remove('active');
                    }

                    document.querySelectorAll('.suggestion-box').forEach(box => {
                        if (!box.contains(e.target) && !box.previousElementSibling.contains(e.target)) {
                            box.classList.remove('active');
                        }
                    });

                    const notifDropdown = document.getElementById('notification-dropdown');
                    const notifBtn = document.getElementById('notification-container');
                    if (!notifDropdown.contains(e.target) && !notifBtn.contains(e.target)) {
                        notifDropdown.classList.remove('active');
                    }
                });

                app.upload.initMap();
                app.utils.loadAnnouncements();
                await app.utils.fetchTopUploaders();

                if (app.realtimeChannel) {
                    window.sb.removeChannel(app.realtimeChannel);
                }

                app.realtimeChannel = window.sb.channel('global-changes')
                    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'photos', filter: 'status=eq.approved' }, payload => {
                        if (app.currentViewMode === 'home') {
                            app.views.loadHome();
                        }
                    })
                    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'photos' }, payload => {
                        if (app.currentPhoto && app.currentPhoto.id === payload.new.id) {
                            const viewEl = document.getElementById('stat-views');
                            if (viewEl) viewEl.innerText = payload.new.views || 0;
                        }
                    })
                    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'vehicles' }, payload => {
                        const upPlate = document.getElementById('up-plate');
                        if (document.getElementById('upload').classList.contains('active') && upPlate && upPlate.value) {
                            if (upPlate.value.replace(/[^A-Z0-9]/gi, '').toUpperCase() === payload.new.license_plate) {
                                app.upload.checkPlate(upPlate.value);
                            }
                        }
                    })
                    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, payload => {
                        if (app.user && payload.new.user_id === app.user.id) {
                            app.notifications.fetch();
                        }
                    })
                    .subscribe((status, err) => {
                        if (status === 'SUBSCRIBED') {
                            console.log('🔌 Connected to Realtime');
                        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
                            console.error('🔌 Realtime Error:', err);
                            const isUploading = document.getElementById('upload').classList.contains('active');
                            if (isUploading) {
                                app.ui.showAlert("Kết nối bị ngắt do lỗi mạng. Vui lòng tải lại trang để đảm bảo upload ổn định.", () => {
                                    window.location.reload();
                                });
                            } else {
                                app.ui.showAlert("Kết nối bị ngắt do lỗi mạng. Web có thể hoạt động không ổn định. Bấm Đồng ý để tải lại trang, hoặc Hủy để tiếp tục sử dụng.",
                                    () => { window.location.reload(); },
                                    () => { console.log("User chose to ignore disconnect"); }
                                );
                            }
                        }
                    });

                window.addEventListener('visibilitychange', () => {
                    if (document.visibilityState === 'hidden') {
                        const isUploading = document.getElementById('upload').classList.contains('active');
                        if (isUploading) {
                            app.ui.showAlert("Kết nối bị ngắt do chuyển tab hoặc không hoạt động. Vui lòng tải lại trang để đảm bảo upload ổn định.", () => {
                                window.location.reload();
                            });
                        } else {
                            app.ui.showAlert("Kết nối bị ngắt do chuyển tab hoặc không hoạt động. Web có thể hoạt động không ổn định. Bấm Đồng ý để tải lại trang, hoặc Hủy để tiếp tục sử dụng.",
                                () => { window.location.reload(); },
                                () => { console.log("User chose to ignore disconnect"); }
                            );
                        }
                    } else if (document.visibilityState === 'visible') {
                        if (!app.isReinitializing) {
                            app.reinitializeComponents();
                        }

                        const state = app.realtimeChannel?.state;
                        if (state !== 'joined' && state !== 'joining') {
                            console.log('🔄 Tab visible: Reconnecting Realtime...');
                            if (app.realtimeChannel) window.sb.removeChannel(app.realtimeChannel);
                            window.sb.realtime.connect();
                        }
                    }
                });
            },

            reinitializeComponents: async () => {
                if (app.isReinitializing) return;
                app.isReinitializing = true;

                try {
                    if (app.uploadMap) {
                        setTimeout(() => app.uploadMap.invalidateSize(), 100);
                    }
                    if (app.detailMap) {
                        setTimeout(() => app.detailMap.invalidateSize(), 100);
                    }

                    if (document.getElementById('upload').classList.contains('active')) {
                        app.upload.initDraggable();
                    }

                    if (document.getElementById('admin').classList.contains('active')) {
                        app.admin.loadTab(app.adminTab);
                    }

                    if (app.suggestionTimeouts) {
                        Object.keys(app.suggestionTimeouts).forEach(key => clearTimeout(app.suggestionTimeouts[key]));
                    }
                    app.suggestionTimeouts = {};

                    if (app.suggestionControllers) {
                        Object.keys(app.suggestionControllers).forEach(key => {
                            if (app.suggestionControllers[key]) {
                                app.suggestionControllers[key].abort();
                            }
                        });
                    }
                    app.suggestionControllers = {};

                } catch (e) {
                    console.warn('Re-init warning:', e);
                } finally {
                    app.isReinitializing = false;
                }
            },

            handleRoute: () => {
                const path = window.location.pathname;
                const searchParams = new URLSearchParams(window.location.search);

                if (path === '/auth') {
                    if (app.user) window.location.href = '/';
                    else app.views.switch('auth', false);
                } else if (path === '/profile') {
                    app.views.loadAccount();
                } else if (path.startsWith('/user/')) {
                    const username = decodeURIComponent(path.split('/')[2]);
                    if (username) app.views.loadAccount(username);
                    else app.views.loadHome();
                } else if (path === '/upload') {
                    app.views.switch('upload', false);
                } else if (path === '/admin') {
                    app.views.switch('admin', false);
                } else if (path === '/contact') {
                    app.views.loadContact();
                } else if (path.startsWith('/photo/')) {
                    const id = path.split('/')[2];
                    if (id) app.views.loadDetail(id);
                } else if (path.startsWith('/vehicle/')) {
                    const plate = decodeURIComponent(path.split('/')[2]);
                    if (plate) app.views.loadVehiclePage(plate);
                    else app.views.loadHome();
                } else if (path.startsWith('/search')) {
                    const q = searchParams.get('q');
                    const filter = searchParams.get('filter') || 'all';
                    app.search.setFilter(filter, false);

                    if (q) {
                        document.getElementById('search-input').value = decodeURIComponent(q);
                        app.handleSearch();
                    } else {
                        app.views.loadHome();
                    }
                } else {
                    app.views.switch('home', false);
                }
            },

            searchRedirect: (query, filterType = 'all') => {
                window.location.href = `/search?q=${encodeURIComponent(query)}&filter=${filterType}`;
            },

            notifications: {
                toggle: () => {
                    document.getElementById('notification-dropdown').classList.toggle('active');
                },
                fetch: async () => {
                    let notifHTML = '';

                    /*
if (app.activeAnnouncements && app.activeAnnouncements.length > 0) {
    app.activeAnnouncements.forEach(item => {
         notifHTML += `
            <div class="notif-item bg-yellow-50 border-l-4 border-yellow-400">
                <a href="${item.link_url}" target="_blank" class="block">
                    <p class="text-gray-800 font-bold text-xs"><i class="fa-solid fa-bullhorn mr-1 text-yellow-600"></i> ${item.name || 'Thông báo hệ thống'}</p>
                    <img src="${item.image_url}" class="mt-2 rounded-md w-full h-auto object-cover">
                </a>
            </div>`;
    });
}
*/

                    if (!app.user) {
                        const list = document.getElementById('notif-list');
                        if (notifHTML) list.innerHTML = notifHTML;
                        else list.innerHTML = '<div class="p-4 text-center text-gray-400 text-xs">Không có thông báo mới</div>';
                        document.getElementById('notif-badge').style.display = 'none';
                        return;
                    }

                    const { data: notifs } = await window.sb
                        .from('notifications')
                        .select('*')
                        .eq('user_id', app.user.id)
                        .order('created_at', { ascending: false })
                        .limit(50);

                    const list = document.getElementById('notif-list');
                    const badge = document.getElementById('notif-badge');

                    if ((!notifs || notifs.length === 0) && !notifHTML) {
                        list.innerHTML = '<div class="p-4 text-center text-gray-400 text-xs">Không có thông báo mới</div>';
                        badge.style.display = 'none';
                        return;
                    }

                    const unreadCount = notifs ? notifs.filter(n => !n.is_read).length : 0;
                    if (unreadCount > 0) {
                        badge.innerText = unreadCount > 9 ? '9+' : unreadCount;
                        badge.style.display = 'block';
                    } else {
                        badge.style.display = 'none';
                    }

                    if (notifs && notifs.length > 0) {
                        notifHTML += notifs.map(n => `
                            <div class="notif-item ${!n.is_read ? 'unread' : ''}">
                                <p class="text-gray-800">${app.utils.cleanText(n.message)}</p>
                                <p class="notif-time">${new Date(n.created_at).toLocaleString('vi-VN')}</p>
                            </div>
                        `).join('');
                    }

                    list.innerHTML = notifHTML;
                },
                markAllRead: async () => {
                    if (!app.user) return;
                    await window.sb.from('notifications').update({ is_read: true }).eq('user_id', app.user.id);
                    app.notifications.fetch();
                },
                add: async (userId, message) => {
                    const { count } = await window.sb.from('notifications').select('*', { count: 'exact', head: true }).eq('user_id', userId);
                    if (count >= 50) {
                        const { data: oldest } = await window.sb.from('notifications').select('id').eq('user_id', userId).order('created_at', { ascending: true }).limit(1).single();
                        if (oldest) await window.sb.from('notifications').delete().eq('id', oldest.id);
                    }
                    await window.sb.from('notifications').insert({ user_id: userId, message: message });
                }
            },

            search: {
                toggleFilter: () => {
                    document.getElementById('search-filter-menu').classList.toggle('active');
                },
                setFilter: (type, updateUrl = true) => {
                    app.currentFilter = type;

                    document.querySelectorAll('.filter-item').forEach(item => {
                        item.classList.remove('selected');
                        item.querySelector('.check-icon').classList.add('opacity-0');
                        if (item.dataset.filter === type) {
                            item.classList.add('selected');
                            item.querySelector('.check-icon').classList.remove('opacity-0');
                        }
                    });

                    document.getElementById('search-filter-menu').classList.remove('active');

                    if (updateUrl && window.location.pathname.includes('/search')) {
                        app.handleSearch();
                    }
                }
            },

            handleSearch: async () => {
                const query = document.getElementById('search-input').value.trim().toLowerCase();
                const clearBtn = document.getElementById('btn-clear-search');
                const filterType = app.currentFilter;

                if (!query) {
                    if (window.location.pathname !== '/') window.location.href = '/';
                    return app.views.loadHome();
                }

                const currentParams = new URLSearchParams(window.location.search);
                if (!window.location.pathname.includes('/search') || currentParams.get('q') !== query || currentParams.get('filter') !== filterType) {
                    window.location.href = `/search?q=${encodeURIComponent(query)}&filter=${filterType}`;
                    return;
                }

                app.views.switch('home', false);
                app.currentViewMode = 'search';
                document.getElementById('hero-section').style.display = 'none';
                document.getElementById('load-more-container').classList.add('hidden');
                document.getElementById('db-stats-section').style.display = 'none';

                const profileCardsContainer = document.getElementById('search-profile-cards');
                profileCardsContainer.innerHTML = '';
                profileCardsContainer.classList.add('hidden');

                let filterName = "Tất cả";
                const filterEl = document.querySelector(`.filter-item[data-filter="${filterType}"] span`);
                if (filterEl) filterName = filterEl.innerText;

                // Dùng phương thức textContent để chống XSS (mã hóa thẻ HTML thành văn bản thuần)
                const safeQuery = document.createElement('div');
                safeQuery.textContent = query;
                document.getElementById('grid-title').innerHTML = `Kết quả tìm kiếm: "${safeQuery.textContent}" <span class="text-gray-500 font-normal text-xs ml-2">(Lọc theo: ${filterName})</span>`;
                clearBtn.classList.remove('hidden');

                const grid = document.getElementById('photo-grid');
                grid.innerHTML = '<div class="col-span-full text-center py-10 text-gray-500"><i class="fa-solid fa-circle-notch fa-spin"></i> Đang tìm kiếm...</div>';

                try {
                    let cardsHTML = '';

                    // Lọc theo người đăng
                    if (filterType === 'uploader' || filterType === 'all') {
                        const { data: usersData, error: uError } = await window.sb
                            .from('profiles')
                            .select('id, username, avatar_url, role')
                            .ilike('username', `%${query}%`)
                            .limit(5);

                        if (!uError && usersData && usersData.length > 0) {
                            for (const user of usersData) {
                                const { count } = await window.sb.from('photos').select('*', { count: 'exact', head: true }).eq('uploader_id', user.id).eq('status', 'approved');
                                // Dùng proxy để tối ưu avatar
                                const rawAvatar = user.avatar_url ? user.avatar_url.replace(/"/g, '&quot;') : null;
                                const avatarSrc = rawAvatar ? app.utils.getProxiedUrl(rawAvatar) : DEFAULT_AVATAR;
                                const safeUsername = app.utils.cleanText(user.username);
                                const userBadges = app.utils.getBadgesHTML(user.id, user.role);
                                cardsHTML += `
                                    <div class="bg-white border border-gray-200 rounded-md p-4 flex items-center gap-4 cursor-pointer hover:shadow-md transition" onclick="app.views.loadUserProfile('${safeUsername}')">
                                        <img loading="lazy" decoding="async" src="${avatarSrc}" onerror="this.onerror=null;this.src='${DEFAULT_AVATAR}';" class="w-12 h-12 rounded-full object-cover bg-gray-100">
                                        <div class="overflow-hidden">
                                            <div class="font-bold text-black text-sm flex items-center truncate">${safeUsername} ${userBadges}</div>
                                            <div class="text-xs text-gray-500">${count || 0} ảnh đã đăng</div>
                                        </div>
                                    </div>
                                `;
                            }
                        }
                    }

                    // Lọc thẻ Xe (Dành cho Search Biển số, Model, Tuyến...)
                    if (filterType === 'plate' || filterType === 'model' || filterType === 'operator' || filterType === 'all') {
                        const { data: vData } = await window.sb.from('vehicles')
                            .select('*')
                            .or(`license_plate.ilike.%${query}%,model.ilike.%${query}%,operator.ilike.%${query}%`)
                            .limit(5);

                        if (vData && vData.length > 0) {
                            for (const v of vData) {
                                const safePlate = app.utils.cleanText(v.license_plate);
                                const safeModel = app.utils.cleanText(v.model || 'Chưa rõ Model');
                                const safeOp = app.utils.cleanText(v.operator);
                                cardsHTML += `
                                    <div class="bg-white border border-gray-200 rounded-md p-4 flex items-center gap-4 cursor-pointer hover:shadow-md transition" onclick="app.views.loadVehiclePage('${safePlate}')">
                                        <div class="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xl shrink-0"><i class="fa-solid fa-bus"></i></div>
                                        <div class="overflow-hidden">
                                            <div class="font-bold text-black text-sm truncate">${safePlate}</div>
                                            <div class="text-xs text-gray-500 truncate" title="${safeModel} - ${safeOp}">${safeModel} - ${safeOp}</div>
                                        </div>
                                    </div>
                                `;
                            }
                        }
                    }

                    if (cardsHTML) {
                        profileCardsContainer.innerHTML = cardsHTML;
                        profileCardsContainer.classList.remove('hidden');
                    }

                    const { data: allPhotos, error } = await window.sb
                        .from('photos')
                        .select('*, profiles(id, username, avatar_url, role), vehicles(*)')
                        .eq('status', 'approved')
                        .order('taken_at', { ascending: false, nullsFirst: false })
                        .order('created_at', { ascending: false })
                        .limit(500);

                    if (error) throw error;

                    if (!allPhotos) {
                        grid.innerHTML = '<div class="col-span-full text-center py-10 text-gray-500">Không tìm thấy kết quả nào.</div>';
                        return;
                    }

                    const results = allPhotos.filter(p => {
                        const plate = (p.license_plate || '').toLowerCase();
                        const currentPlate = (p.vehicles?.license_plate || '').toLowerCase();
                        const op = (p.vehicles?.operator || '').toLowerCase();
                        const route = (p.vehicles?.route_no || '').toLowerCase();
                        const model = (p.vehicles?.model || '').toLowerCase();
                        const uploader = (p.profiles?.username || '').toLowerCase();
                        const camera = (p.camera_model || '').toLowerCase();

                        if (filterType === 'plate') {
                            return plate.includes(query) || currentPlate.includes(query);
                        } else if (filterType === 'route') {
                            return route.includes(query);
                        } else if (filterType === 'operator') {
                            return op.includes(query);
                        } else if (filterType === 'model') {
                            return model.includes(query);
                        } else if (filterType === 'uploader') {
                            return uploader.includes(query);
                        } else if (filterType === 'camera') {
                            return camera.includes(query);
                        } else {
                            return plate.includes(query) || currentPlate.includes(query) || op.includes(query) || route.includes(query) || uploader.includes(query) || model.includes(query) || camera.includes(query);
                        }
                    });

                    if (results.length === 0) {
                        grid.innerHTML = '<div class="col-span-full text-center py-10 text-gray-500">Không tìm thấy kết quả nào trùng khớp.</div>';
                        return;
                    }

                    app.currentSearchResults = results;
                    app.loadedCount = 0;
                    grid.innerHTML = '';
                    app.views.loadMorePhotos();

                } catch (err) {
                    console.error(err);
                    grid.innerHTML = '<div class="col-span-full text-center py-10 text-red-500">Lỗi khi tìm kiếm: ' + err.message + '</div>';
                }
            },

            setUser: async (user) => {
                app.user = user;
                if (user) {
                    const name = user.user_metadata.username;

                    try {
                        const { data: profile } = await window.sb.from('profiles').select('role').eq('id', user.id).maybeSingle();
                        app.role = profile?.role || 'user';
                    } catch (e) { app.role = 'user'; }

                    document.getElementById('nav-username').innerText = name;

                    app.auth.close();

                    if (app.role === 'admin' || app.role === 'manager') {
                        document.getElementById('nav-admin').classList.remove('hidden');
                        app.admin.checkNotification();
                    } else {
                        document.getElementById('nav-admin').classList.add('hidden');
                    }

                    app.notifications.fetch();
                    window.sb.channel('public:notifications')
                        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, payload => {
                            app.notifications.fetch();
                        })
                        .subscribe();

                } else {
                    document.getElementById('nav-username').innerText = 'Tài khoản';
                    document.getElementById('nav-admin').classList.add('hidden');
                    app.role = 'user';
                    app.notifications.fetch();
                }
            },

            views: {
                switch: async (id, updateUrl = true) => {
                    if (id === 'home' && window.location.pathname !== '/' && !window.location.pathname.startsWith('/search')) {
                        window.location.href = '/';
                        return;
                    }
                    if (id === 'upload' && window.location.pathname !== '/upload') {
                        window.location.href = '/upload';
                        return;
                    }
                    if (id === 'admin' && window.location.pathname !== '/admin') {
                        window.location.href = '/admin';
                        return;
                    }

                    if (id === 'admin') {
                        if (!app.user) {
                            window.location.href = '/auth';
                            return;
                        }
                        const { data: securityCheck } = await window.sb.from('profiles').select('role').eq('id', app.user.id).single();
                        if (!securityCheck || (securityCheck.role !== 'admin' && securityCheck.role !== 'manager')) {
                            app.ui.showAlert("Truy cập bị từ chối: Bạn không có quyền truy cập.");
                            if (window.location.pathname === '/admin') window.history.pushState({}, '', '/');
                            app.views.switch('home', false);
                            return;
                        }
                    }

                    if (id === 'auth') {
                        window.dispatchEvent(new CustomEvent('auth-opened'));
                    }

                    const searchBox = document.getElementById('header-search-box');
                    if (id === 'upload') {
                        searchBox.classList.add('hidden');
                        setTimeout(() => app.uploadMap.invalidateSize(), 200);
                    } else {
                        searchBox.classList.remove('hidden');
                    }

                    if (id === 'upload' && !app.user) {
                        window.location.href = '/auth';
                    }

                    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
                    document.getElementById(id).classList.add('active');
                    window.scrollTo(0, 0);

                    if (id === 'home' && window.location.pathname === '/') {
                        app.views.loadHome();
                    }
                    if (id === 'account') {

                    }
                    if (id === 'admin') {
                        app.admin.refreshCounts();
                        app.admin.loadTab(app.adminTab);
                    }
                },

                loadUserProfile: (username) => {
                    window.location.href = `/user/${encodeURIComponent(username)}`;
                },

                loadHome: async () => {
                    app.currentViewMode = 'home';
                    document.title = 'VNBUSARCHIVE';
                    document.getElementById('hero-section').style.display = 'block';
                    document.getElementById('db-stats-section').style.display = 'block';
                    document.getElementById('grid-title').innerText = "Ảnh mới nhất đã được duyệt";
                    document.getElementById('search-input').value = "";
                    document.getElementById('btn-clear-search').classList.add('hidden');
                    document.getElementById('load-more-container').classList.add('hidden');
                    document.getElementById('search-profile-cards').classList.add('hidden');
                    app.search.setFilter('all', false);

                    app.loadedCount = 0;

                    const { data: topPhotos } = await window.sb
                        .from('photos')
                        .select(`*, profiles(id, username, role), vehicles(*)`)
                        .eq('status', 'approved')
                        .order('views', { ascending: false, nullsFirst: false })
                        .limit(5);

                    const heroMain = document.getElementById('hero-main');
                    const heroSub = document.getElementById('hero-sub');

                    if (topPhotos && topPhotos.length > 0) {
                        const main = topPhotos[0];
                        const safeMainPlate = app.utils.cleanText(main.license_plate);
                        const safeMainUser = app.utils.cleanText(main.profiles?.username);
                        heroMain.innerHTML = `
                            <img src="${app.utils.getProxiedUrl(main.url)}" class="w-full h-[400px] object-cover block hover:scale-105 transition-transform duration-700">
                            <div class="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 pt-12">
                                <p class="text-white font-bold text-lg tracking-tight flex items-center flex-wrap gap-y-1">${safeMainPlate} - ${safeMainUser}</p>
                                <p class="text-gray-300 text-xs mt-1"><i class="fa-solid fa-eye mr-1"></i> ${main.views || 0} lượt xem</p>
                            </div>
                        `;
                        heroMain.onclick = () => app.views.loadDetail(main.id);

                        heroSub.innerHTML = '';
                        for (let i = 1; i < topPhotos.length; i++) {
                            const p = topPhotos[i];
                            heroSub.innerHTML += `
                                <div class="relative group cursor-pointer h-[196px] rounded-md overflow-hidden" onclick="app.views.loadDetail(${p.id})">
                                    <img src="${app.utils.getProxiedUrl(p.url)}" class="w-full h-full object-cover hover:scale-105 transition-transform duration-500">
                                    <div class="absolute bottom-0 left-0 bg-black/60 text-white text-[10px] w-full p-1.5 truncate backdrop-blur-sm">
                                        <i class="fa-solid fa-eye mr-1"></i> ${p.views || 0}
                                    </div>
                                </div>`;
                        }
                    } else {
                        heroMain.innerHTML = '<div class="w-full h-[400px] flex items-center justify-center text-gray-400">Chưa có dữ liệu nổi bật</div>';
                        heroSub.innerHTML = '';
                    }

                    const grid = document.getElementById('photo-grid');
                    const { data: photos } = await window.sb
                        .from('photos')
                        .select(`*, profiles(id, username, role), vehicles(*)`)
                        .eq('status', 'approved')
                        .order('created_at', { ascending: false })
                        .range(0, 19);

                    if (!photos || photos.length === 0) {
                        grid.innerHTML = '<div class="col-span-full text-center py-10">Chưa có ảnh nào.</div>';
                        return;
                    }

                    app.loadedCount = photos.length;
                    if (photos.length === 20) document.getElementById('load-more-container').classList.remove('hidden');

                    grid.innerHTML = photos.map(p => app.views.renderPhotoCard(p)).join('');

                    try {
                        const { count: photoCount } = await window.sb.from('photos').select('*', { count: 'exact', head: true }).eq('status', 'approved');
                        const { count: vehicleCount } = await window.sb.from('vehicles').select('*', { count: 'exact', head: true });
                        const { data: routeData } = await window.sb.from('vehicles').select('route_no');

                        let routeCount = 0;
                        if (routeData) {
                            const uniqueRoutes = new Set();
                            routeData.forEach(r => {
                                if (r.route_no && r.route_no !== '---') uniqueRoutes.add(r.route_no.trim().toLowerCase());
                            });
                            routeCount = uniqueRoutes.size;
                        }

                        document.getElementById('db-stat-photos').innerText = photoCount || 0;
                        document.getElementById('db-stat-vehicles').innerText = vehicleCount || 0;
                        document.getElementById('db-stat-routes').innerText = routeCount || 0;
                    } catch (e) {
                        console.error("Lỗi tải thông kê:", e);
                    }

                    app.newsboard.checkAndShow();
                    app.views.loadRecommendations(); // Chạy hàm đề xuất
                },

                loadRecommendations: async () => {
                    const recSection = document.getElementById('recommendation-section');
                    const recGrid = document.getElementById('rec-grid');

                    try {
                        let prefs = JSON.parse(localStorage.getItem('vnbus_prefs'));
                        
                        // Lấy ra Top 1 lịch sử xem cho từng hạng mục từ localStorage
                        const getTop = (obj) => Object.keys(obj).reduce((a, b) => obj[a] > obj[b] ? a : b, '');
                        const topRoute = prefs ? getTop(prefs.routes || {}) : null;
                        const topOp = prefs ? getTop(prefs.ops || {}) : null;
                        const topModel = prefs ? getTop(prefs.models || {}) : null;

                        // Nếu không đăng nhập và cũng không có lịch sử duyệt thì ẩn luôn
                        if (!app.user && !topRoute && !topOp && !topModel) {
                            return recSection.classList.add('hidden');
                        }

                        recSection.classList.remove('hidden');
                        recGrid.innerHTML = '<div class="col-span-full text-center py-2 text-xs font-bold text-gray-700"><i class="fa-solid fa-spinner fa-spin"></i> Đang chọn lọc...</div>';

                        // Lấy 100 ảnh mới nhất đã duyệt
                        const { data: recentPhotos } = await window.sb
                            .from('photos')
                            .select('*, vehicles(*)')
                            .eq('status', 'approved')
                            .order('created_at', { ascending: false })
                            .limit(100);

                        if (!recentPhotos || recentPhotos.length === 0) return recSection.classList.add('hidden');

                        let matched =[];

                        if (!app.user) {
                            // ==============================================
                            // LOGIC 1: KHI CHƯA ĐĂNG NHẬP (GIỮ NGUYÊN NHƯ CŨ)
                            // ==============================================
                            matched = recentPhotos.filter(p => {
                                const v = p.vehicles;
                                if (!v) return false;
                                return (topRoute && v.route_no === topRoute) ||
                                    (topOp && v.operator === topOp) ||
                                    (topModel && v.model === topModel);
                            });

                            // Lọc trùng ID, đảo ngẫu nhiên và lấy 8 ảnh
                            matched = Array.from(new Map(matched.map(item => [item.id, item])).values());
                            matched = matched.sort(() => 0.5 - Math.random()).slice(0, 8);
                        } else {
                            // ==============================================
                            // LOGIC 2: KHI ĐÃ ĐĂNG NHẬP (CÓ TÍNH ĐIỂM ƯU TIÊN)
                            // ==============================================
                            let likedRoutes = new Set();
                            let likedOps = new Set();
                            let likedModels = new Set();
                            let likedPhotoIds = new Set();

                            // Lấy danh sách ảnh user đã Like từ DB
                            const { data: likedData } = await window.sb.from('photo_likes').select('photo_id').eq('user_id', app.user.id);
                            const likedIds = likedData ? likedData.map(l => l.photo_id) :[];

                            if (likedIds.length > 0) {
                                likedIds.forEach(id => likedPhotoIds.add(id));
                                
                                // Truy xuất thông tin (Tuyến, Đơn vị, Model) của các ảnh đã like
                                const { data: likedPhotos } = await window.sb
                                    .from('photos')
                                    .select('vehicles(route_no, operator, model)')
                                    .in('id', likedIds);
                                    
                                if (likedPhotos) {
                                    likedPhotos.forEach(p => {
                                        if (p.vehicles) {
                                            if (p.vehicles.route_no && p.vehicles.route_no !== '---') likedRoutes.add(p.vehicles.route_no);
                                            if (p.vehicles.operator && p.vehicles.operator !== '---') likedOps.add(p.vehicles.operator);
                                            if (p.vehicles.model && p.vehicles.model !== '---') likedModels.add(p.vehicles.model);
                                        }
                                    });
                                }
                            }

                            // Nếu user chưa like gì và cũng không có LocalStorage thì ẩn
                            if (likedIds.length === 0 && !topRoute && !topOp && !topModel) {
                                return recSection.classList.add('hidden');
                            }

                            // Quét và chấm điểm 100 ảnh mới nhất
                            let scoredPhotos =[];
                            recentPhotos.forEach(p => {
                                // Bỏ qua ảnh user đã thả tim rồi (để luôn gợi ý ảnh mới mẻ)
                                if (likedPhotoIds.has(p.id)) return; 

                                const v = p.vehicles;
                                if (!v) return;

                                let score = 0;
                                
                                // 1 ĐIỂM: Dành cho các thông số hiện tại có sẵn trong LocalStorage
                                if (topRoute && v.route_no === topRoute) score += 1;
                                if (topOp && v.operator === topOp) score += 1;
                                if (topModel && v.model === topModel) score += 1;

                                // 2 ĐIỂM: Dành cho các thông số ưu tiên mà User đã thả tim
                                if (v.route_no && likedRoutes.has(v.route_no)) score += 2;
                                if (v.operator && likedOps.has(v.operator)) score += 2;
                                if (v.model && likedModels.has(v.model)) score += 2;

                                if (score > 0) {
                                    p._score = score;
                                    scoredPhotos.push(p);
                                }
                            });

                            // Lọc trùng ID
                            scoredPhotos = Array.from(new Map(scoredPhotos.map(item => [item.id, item])).values());
                            
                            // Sắp xếp theo điểm giảm dần. Nếu bằng điểm thì xáo trộn ngẫu nhiên để không bị lặp.
                            scoredPhotos.sort((a, b) => {
                                if (b._score !== a._score) return b._score - a._score;
                                return 0.5 - Math.random();
                            });

                            // Lấy 8 ảnh cao điểm nhất
                            matched = scoredPhotos.slice(0, 8);
                        }

                        if (matched.length === 0) return recSection.classList.add('hidden');

                        recGrid.innerHTML = matched.map(p => `
                            <div class="relative group cursor-pointer aspect-square rounded-md overflow-hidden shadow-sm hover:shadow-lg transition-all border border-white/40" onclick="app.views.loadDetail(${p.id})">
                                <img loading="lazy" decoding="async" src="${app.utils.getProxiedUrl(p.url)}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500">
                                <div class="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/80 to-transparent p-2 text-white">
                                    <div class="text-[10px] font-bold truncate tracking-wide">${p.license_plate}</div>
                                </div>
                            </div>
                        `).join('');

                    } catch (e) {
                        console.error("Recommend logic error:", e);
                        recSection.classList.add('hidden');
                    }
                },

                loadMorePhotos: async () => {
                    const btn = document.querySelector('#load-more-container button');
                    const originalText = btn.innerHTML;
                    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang tải...';
                    btn.disabled = true;

                    const start = app.loadedCount;
                    const end = start + 11;
                    const grid = document.getElementById('photo-grid');

                    if (app.currentViewMode === 'search') {
                        const photos = app.currentSearchResults.slice(start, end + 1);
                        if (photos.length > 0) {
                            grid.innerHTML += photos.map(p => app.views.renderPhotoCard(p)).join('');
                            app.loadedCount += photos.length;
                            if (app.loadedCount >= app.currentSearchResults.length) {
                                document.getElementById('load-more-container').classList.add('hidden');
                            } else {
                                document.getElementById('load-more-container').classList.remove('hidden');
                            }
                        } else {
                            document.getElementById('load-more-container').classList.add('hidden');
                        }
                    } else {
                        const { data: photos } = await window.sb
                            .from('photos')
                            .select(`*, profiles(id, username, role), vehicles(*)`)
                            .eq('status', 'approved')
                            .order('created_at', { ascending: false })
                            .range(start, end);

                        if (photos && photos.length > 0) {
                            grid.innerHTML += photos.map(p => app.views.renderPhotoCard(p)).join('');
                            app.loadedCount += photos.length;

                            if (photos.length < 12) document.getElementById('load-more-container').classList.add('hidden');
                        } else {
                            document.getElementById('load-more-container').classList.add('hidden');
                        }
                    }

                    btn.innerHTML = originalText;
                    btn.disabled = false;
                },

                renderPhotoCard: (p) => {
                    const safePlate = app.utils.cleanText(p.license_plate);
                    const safeOp = app.utils.cleanText(p.vehicles?.operator || 'Đã bị xóa');
                    const safeUser = app.utils.cleanText(p.profiles?.username || 'Ẩn danh');

                    return `
                        <div class="bg-white border border-vbs-border hover:shadow-md cursor-pointer rounded-md overflow-hidden transition-all" onclick="app.views.loadDetail(${p.id})">
                            <div class="aspect-[3/2] overflow-hidden bg-gray-100">
                                <img loading="lazy" src="${app.utils.getProxiedUrl(p.url)}" class="w-full h-full object-cover hover:scale-105 transition-transform duration-500">
                            </div>
                            <div class="p-3">
                                <div class="font-bold text-sm text-black">${safePlate}</div>
                                <div class="text-xs text-gray-600 font-semibold truncate">${safeOp}</div>
                                <div class="text-[10px] text-gray-400 mt-2 flex justify-between">
                                    <span>${safeUser}</span>
                                    <span>${new Date(p.created_at).toLocaleDateString('vi-VN')}</span>
                                </div>
                            </div>
                        </div>
                    `;
                },

                loadAccount: async (usernameStr = null) => {
                    let targetUsername = usernameStr;
                    let isOwnProfile = false;

                    if (!targetUsername) {
                        if (!app.user) {
                            window.location.href = '/auth';
                            return;
                        }
                        targetUsername = app.user.user_metadata.username;
                        isOwnProfile = true;
                        if (window.location.pathname !== '/profile') {
                            window.location.href = '/profile';
                            return;
                        }
                    } else {
                        if (window.location.pathname !== `/user/${encodeURIComponent(targetUsername)}`) {
                            window.location.href = `/user/${encodeURIComponent(targetUsername)}`;
                            return;
                        }
                        isOwnProfile = (app.user && app.user.user_metadata.username === targetUsername);
                    }

                    app.views.switch('account', false);
                    document.title = isOwnProfile ? 'Tài khoản của tôi | VNBUSARCHIVE' : `Hồ sơ: ${targetUsername} | VNBUSARCHIVE`;

                    const { data: profile } = await window.sb.from('profiles').select('id, username, avatar_url, role').eq('username', targetUsername).single();

                    if (!profile) {
                        app.ui.showAlert("Không tìm thấy người dùng này.");
                        return app.views.loadHome();
                    }

                    const targetUserId = profile.id;

                    const badges = app.utils.getBadgesHTML(profile.id, profile.role);
                    document.getElementById('acc-name').innerHTML = `${profile.username} ${badges}`;
                    document.getElementById('acc-email').innerText = isOwnProfile ? app.user.email : '';

                    const avatarIcon = document.getElementById('acc-avatar-icon');
                    const avatarImg = document.getElementById('acc-avatar-img');
                    if (profile.avatar_url) {
                        avatarImg.onerror = () => {
                            avatarImg.src = DEFAULT_AVATAR;
                            avatarImg.classList.remove('hidden');
                            avatarIcon.classList.add('hidden');
                        };
                        avatarImg.src = app.utils.getProxiedUrl(profile.avatar_url);
                        avatarImg.classList.remove('hidden');
                        avatarIcon.classList.add('hidden');
                    } else {
                        avatarImg.src = DEFAULT_AVATAR;
                        avatarImg.classList.remove('hidden');
                        avatarIcon.classList.add('hidden');
                    }

                    const privateControls = document.getElementById('acc-private-controls');
                    const likedSection = document.getElementById('acc-liked-section');
                    const reportBtn = document.getElementById('btn-report-profile');

                    if (isOwnProfile) {
                        privateControls.classList.remove('hidden');
                        likedSection.classList.remove('hidden');
                        reportBtn.classList.add('hidden');
                        document.getElementById('profile-stats-title').innerText = "THỐNG KÊ HOẠT ĐỘNG";
                        document.getElementById('profile-photos-title').innerText = "Ảnh của bạn";
                    } else {
                        privateControls.classList.add('hidden');
                        likedSection.classList.add('hidden');
                        reportBtn.classList.remove('hidden');
                        document.getElementById('profile-stats-title').innerText = "THỐNG KÊ CỦA " + profile.username.toUpperCase();
                        document.getElementById('profile-photos-title').innerText = "Ảnh đã đăng";
                    }

                    let query = window.sb.from('photos')
                        .select('id, url, status, views, license_plate, created_at, likes')
                        .eq('uploader_id', targetUserId)
                        .order('created_at', { ascending: false });

                    if (!isOwnProfile) {
                        query = query.eq('status', 'approved');
                    }

                    const { data: photos, error } = await query;

                    if (error) return console.error(error);

                    let totalViews = 0;
                    let totalLikes = 0;

                    const grid = document.getElementById('my-photos-grid');
                    grid.innerHTML = '';

                    if (photos.length === 0) {
                        grid.innerHTML = isOwnProfile ? '<p class="text-xs text-gray-500 col-span-4">Bạn chưa đăng ảnh nào.</p>' : '<p class="text-xs text-gray-500 col-span-4">Người dùng này chưa có ảnh nào được duyệt.</p>';
                    } else {
                        const photoIds = photos.map(p => p.id);

                        if (photoIds.length > 0) {
                            const { count } = await window.sb.from('photo_likes').select('*', { count: 'exact', head: true }).in('photo_id', photoIds);
                            totalLikes = count || 0;
                        }

                        photos.forEach(p => {
                            if (p.status !== 'denied') {
                                totalViews += (p.views || 0);
                            }

                            let statusBadge = '';
                            if (isOwnProfile) {
                                if (p.status === 'pending') statusBadge = '<span class="absolute top-0 right-0 bg-yellow-500 text-white text-[10px] px-1.5 py-0.5 font-bold rounded-bl-md">Đang chờ duyệt</span>';
                                else if (p.status === 'denied') statusBadge = '<span class="absolute top-0 right-0 bg-red-600 text-white text-[10px] px-1.5 py-0.5 font-bold rounded-bl-md">Đã từ chối</span>';
                                else statusBadge = '<span class="absolute top-0 right-0 bg-green-600 text-white text-[10px] px-1.5 py-0.5 font-bold rounded-bl-md">Đã được duyệt</span>';
                            }

                            grid.innerHTML += `
                                <div class="profile-photo-item cursor-pointer" onclick="app.views.loadDetail(${p.id})">
                                    <img loading="lazy" src="${app.utils.getProxiedUrl(p.url)}" class="w-full h-full object-cover">
                                    ${statusBadge}
                                    <div class="absolute bottom-0 left-0 bg-black/60 text-white text-[10px] w-full p-1.5 truncate backdrop-blur-sm">
                                        ${p.license_plate} (${p.status === 'denied' ? 0 : (p.views || 0)})
                                    </div>
                                </div>
                            `;
                        });
                    }

                    document.getElementById('my-stat-photos').innerText = photos.length;
                    document.getElementById('my-stat-views').innerText = totalViews;
                    document.getElementById('my-stat-likes').innerText = totalLikes;

                    if (isOwnProfile) {
                        const likedGrid = document.getElementById('liked-photos-grid');
                        likedGrid.innerHTML = '<p class="text-xs text-gray-500 col-span-4">Đang tải...</p>';

                        const { data: likedData } = await window.sb.from('photo_likes').select('photo_id').eq('user_id', app.user.id);
                        const likedIds = likedData ? likedData.map(l => l.photo_id) : [];

                        if (likedIds.length === 0) {
                            likedGrid.innerHTML = '<p class="text-xs text-gray-500 col-span-4">Bạn chưa thích ảnh nào.</p>';
                        } else {
                            const { data: likedPhotos } = await window.sb
                                .from('photos')
                                .select('*, profiles(username), vehicles(*)')
                                .in('id', likedIds);

                            if (!likedPhotos || likedPhotos.length === 0) {
                                likedGrid.innerHTML = '<p class="text-xs text-gray-500 col-span-4">Không tìm thấy dữ liệu.</p>';
                            } else {
                                likedGrid.innerHTML = likedPhotos.map(p => `
                                    <div class="profile-photo-item cursor-pointer" onclick="app.views.loadDetail(${p.id})">
                                        <img loading="lazy" src="${app.utils.getProxiedUrl(p.url)}" class="w-full h-full object-cover">
                                        <div class="absolute bottom-0 left-0 bg-black/60 text-white text-[10px] w-full p-1.5 truncate backdrop-blur-sm">
                                            ${p.license_plate} - ${p.vehicles?.operator || 'N/A'}
                                        </div>
                                    </div>
                                `).join('');
                            }
                        }
                    }
                },

                loadDetail: async (photoId) => {
                    if (window.location.pathname !== `/photo/${photoId}`) {
                        window.location.href = `/photo/${photoId}`;
                        return;
                    }

                    const { data: photo } = await window.sb
                        .from('photos')
                        .select(`*, profiles(id, username, avatar_url, role), vehicles(*)`)
                        .eq('id', photoId)
                        .single();

                    if (!photo) return app.views.loadHome();

                    app.currentPhoto = photo;
                    app.currentPlate = photo.license_plate;
                    const v = photo.vehicles;
                    app.currentVehicle = v;

                    // --- THEO DÕI SỞ THÍCH NGƯỜI DÙNG LƯU VÀO CACHE ---
                    if (v) {
                        try {
                            let prefs = JSON.parse(localStorage.getItem('vnbus_prefs') || '{"routes":{}, "ops":{}, "models":{}}');
                            if (v.route_no && v.route_no !== '---') prefs.routes[v.route_no] = (prefs.routes[v.route_no] || 0) + 1;
                            if (v.operator && v.operator !== '---') prefs.ops[v.operator] = (prefs.ops[v.operator] || 0) + 1;
                            if (v.model && v.model !== '---') prefs.models[v.model] = (prefs.models[v.model] || 0) + 1;
                            localStorage.setItem('vnbus_prefs', JSON.stringify(prefs));
                        } catch (e) { }
                    }
                    // -------------------------------------------------

                    const isDenied = photo.status === 'denied';
                    const isPending = photo.status === 'pending';

                    if (isPending) {
                        if (!app.user || app.user.id !== photo.uploader_id) {
                            app.ui.showAlert("Bạn không có quyền xem ảnh đang chờ duyệt này.");
                            return app.views.loadHome();
                        }
                    }

                    if (isDenied) {
                        if (!app.user || app.user.id !== photo.uploader_id) {
                            app.ui.showAlert("Bạn không có quyền xem ảnh bị từ chối này.");
                            return app.views.loadHome();
                        }
                        document.getElementById('denial-reason-box').classList.remove('hidden');
                        document.getElementById('denial-reason-text').innerText = photo.denial_reason || 'Không rõ lý do';
                    } else {
                        document.getElementById('denial-reason-box').classList.add('hidden');
                    }

                    const views = isDenied ? 0 : ((photo.views || 0) + 1);

                    if (!isDenied) {
                        await window.sb.from('photos').update({ views: views }).eq('id', photoId);
                    }

                    document.getElementById('detail-title').innerText = `${photo.license_plate} - ${v?.operator || 'Đã bị xóa'}`;
                    document.title = `${photo.license_plate} - ${v?.operator || 'Đã bị xóa'} | VNBUSARCHIVE`;
                    document.getElementById('crumb-model').innerText = photo.license_plate;

                    // SỬ DỤNG PROXY ĐỂ LOAD NHANH & BẤM VÀO ĐỂ PHÓNG TO
                    const imgEl = document.getElementById('detail-img');
                    const proxyUrl = app.utils.getProxiedUrl(photo.url);

                    imgEl.src = proxyUrl;
                    imgEl.title = "Nhấn vào ảnh để phóng to toàn màn hình";
                    imgEl.style.cursor = 'zoom-in';

                    // Tận dụng luôn hàm Zoom của Admin cho người dùng bình thường
                    imgEl.onclick = () => {
                        app.admin.openZoom(proxyUrl);
                    };

                    const safeUploaderName = app.utils.cleanText(photo.profiles?.username || 'Ẩn danh');
                    document.getElementById('detail-copyright').innerHTML = `Bản quyền &copy; <strong>${safeUploaderName}</strong>`;

                    app.edit.cancel();

                    document.getElementById('info-plate').value = photo.license_plate;
                    document.getElementById('info-operator').value = v?.operator || 'Đã bị xóa';
                    document.getElementById('info-type').value = v?.type || '---';
                    document.getElementById('info-route').value = v?.route_no || 'Đã bị xóa';
                    document.getElementById('info-model').value = v?.model || 'Đã bị xóa';
                    document.getElementById('info-location').value = photo.location || '---';
                    document.getElementById('info-note').value = photo.note || '---';

                    const displayDate = photo.taken_at || photo.created_at;
                    document.getElementById('info-date').value = displayDate ? displayDate.split('T')[0] : '';

                    document.getElementById('info-camera').value = photo.camera_model || 'N/A';
                    document.getElementById('info-exif-params').value = photo.exif_params || 'N/A';

                    const statUploaderEl = document.getElementById('stat-uploader');
                    const badges = app.utils.getBadgesHTML(photo.profiles?.id, photo.profiles?.role);

                    const safeAvatar = photo.profiles?.avatar_url ? app.utils.getProxiedUrl(photo.profiles.avatar_url.replace(/"/g, '&quot;')) : DEFAULT_AVATAR;

                    if (photo.profiles?.avatar_url) {
                        statUploaderEl.innerHTML = `<img loading="lazy" decoding="async" src="${safeAvatar}" onerror="this.onerror=null;this.src='${DEFAULT_AVATAR}';" class="w-5 h-5 rounded-full inline-block mr-1 object-cover align-middle"> ${safeUploaderName} ${badges}`;
                    } else {
                        statUploaderEl.innerHTML = `<img loading="lazy" decoding="async" src="${DEFAULT_AVATAR}" class="w-5 h-5 rounded-full inline-block mr-1 object-cover align-middle"> ${safeUploaderName} ${badges}`;
                    }
                    statUploaderEl.onclick = () => app.views.loadUserProfile(photo.profiles?.username);

                    document.getElementById('stat-date').innerText = new Date(photo.created_at).toLocaleDateString('vi-VN');
                    document.getElementById('stat-views').innerText = views;

                    let realLikeCount = 0;
                    const { count } = await window.sb.from('photo_likes').select('*', { count: 'exact', head: true }).eq('photo_id', photoId);
                    realLikeCount = isDenied ? 0 : (count || 0);

                    document.getElementById('stat-likes').innerText = realLikeCount;

                    let isLikedByMe = false;
                    if (app.user) {
                        const { data: likeData } = await window.sb.from('photo_likes').select('user_id').eq('photo_id', photoId).eq('user_id', app.user.id).maybeSingle();
                        if (likeData) isLikedByMe = true;
                    }

                    const likeBtn = document.getElementById('btn-like');
                    const deleteBtn = document.getElementById('btn-request-delete');

                    if (isLikedByMe || isDenied) {
                        likeBtn.classList.replace('bg-black', 'bg-gray-400');
                        likeBtn.innerHTML = isDenied ? 'Ảnh đã bị từ chối' : '<i class="fa-solid fa-check"></i> Đã thích';
                        likeBtn.disabled = isDenied;
                    } else {
                        likeBtn.classList.replace('bg-gray-400', 'bg-black');
                        likeBtn.innerHTML = '<i class="fa-regular fa-thumbs-up"></i> Thích ảnh này';
                        likeBtn.disabled = false;
                    }

                    // Show/hide delete request button
                    deleteBtn.onclick = null; // reset event
                    if (app.user && app.role === 'manager' && !isPending && app.user.id !== photo.uploader_id) {
                        deleteBtn.classList.remove('hidden');
                        deleteBtn.innerHTML = '<i class="fa-solid fa-radiation mr-1"></i> Manager: Xóa ảnh này';
                        deleteBtn.classList.remove('bg-white', 'border-red-500', 'text-red-600', 'hover:bg-red-50');
                        deleteBtn.classList.add('bg-red-600', 'border-red-600', 'text-white', 'hover:bg-red-700');
                        deleteBtn.onclick = () => {
                            app.ui.showDenyPrompt("ADMIN - Xóa ảnh này", async (reason) => {
                                try {
                                    await window.sb.from('photos').update({ status: 'denied', denial_reason: reason }).eq('id', photo.id);
                                    await app.notifications.add(photo.uploader_id, `Ảnh ${photo.license_plate} của bạn đã bị Admin xóa. Lý do: ${reason}`);
                                    app.admin.logAction('admin_delete_from_detail', photo.id, { plate: photo.license_plate, reason: reason });
                                    app.ui.showAlert("Đã tiêu hủy ảnh thành công!", () => app.views.loadHome());
                                } catch (e) { app.ui.showAlert("Lỗi: " + e.message); }
                            });
                        };
                    } else if (app.user && app.user.id === photo.uploader_id) {
                        deleteBtn.classList.remove('hidden');
                        if (isPending) {
                            deleteBtn.innerHTML = '<i class="fa-solid fa-trash-can mr-1"></i> Xóa ảnh (Đang chờ duyệt)';
                            deleteBtn.classList.replace('border-red-500', 'border-gray-500');
                            deleteBtn.classList.replace('text-red-600', 'text-gray-600');
                            deleteBtn.classList.replace('hover:bg-red-50', 'hover:bg-gray-50');
                        } else {
                            deleteBtn.innerHTML = '<i class="fa-solid fa-trash-can mr-1"></i> Yêu cầu xóa ảnh';
                            deleteBtn.classList.replace('border-gray-500', 'border-red-500');
                            deleteBtn.classList.replace('text-gray-600', 'text-red-600');
                            deleteBtn.classList.replace('hover:bg-gray-50', 'hover:bg-red-50');
                        }
                        deleteBtn.onclick = () => app.photo.requestDelete();
                    } else {
                        deleteBtn.classList.add('hidden');
                    }

                    const historyPlate = v?.license_plate || photo.license_plate;
                    app.views.loadHistory(historyPlate);

                    app.views.switch('detail', false);

                    if (photo.location && photo.location !== '---') {
                        app.utils.showDetailMap(photo.location);
                    } else {
                        document.getElementById('detail-map').style.display = 'none';
                    }
                },

                loadHistory: async (plate) => {
                    document.getElementById('history-edit-ui').classList.add('hidden');
                    const tbody = document.getElementById('history-list');
                    tbody.innerHTML = '<tr><td colspan="4" class="text-center py-2"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải...</td></tr>';

                    const { data: history } = await window.sb
                        .from('vehicle_history')
                        .select('*')
                        .eq('license_plate', plate);

                    // Tự động Parse dữ liệu cũ (Text) sang Ngày thật & sắp xếp tăng dần
                    let parsedHistory = (history || []).map(h => {
                        if (!h.effective_date && h.note) {
                            const dateMatch = h.note.match(/Từ ngày:\s*(\d{1,2}\/\d{1,2}\/\d{4})/i);
                            if (dateMatch) {
                                const parts = dateMatch[1].split('/');
                                h.effective_date = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                                h.note = h.note.replace(dateMatch[0], '').trim();
                            }
                        }
                        return h;
                    }).sort((a, b) => new Date(a.effective_date || '1970-01-01') - new Date(b.effective_date || '1970-01-01'));

                    app.vehicle.currentHistoryData = parsedHistory;
                    tbody.innerHTML = '';

                    if (parsedHistory.length > 0) {
                        parsedHistory.forEach(h => {
                            let displayPlate = h.license_plate;
                            let displayNote = h.note || '';

                            const match = displayNote.match(/BKS cũ:\s*([A-Z0-9.-]+)/i);
                            if (match) {
                                displayPlate = match[1];
                                displayNote = displayNote.replace(match[0], '').trim();
                            }
                            displayNote = displayNote.replace(/^[-,]\s*/, '').trim();

                            const safePlate = app.utils.cleanText(displayPlate);
                            const safeOp = app.utils.cleanText(h.operator);
                            const safeRoute = app.utils.cleanText(h.route || '-');
                            const safeNote = app.utils.cleanText(displayNote);

                            tbody.innerHTML += `
                                <tr>
                                    <td class="font-bold">${safePlate}</td>
                                    <td>${safeOp}</td>
                                    <td>${safeRoute}</td>
                                    <td class="text-xs text-gray-500">${safeNote}</td>
                                </tr>
                            `;
                        });
                    } else {
                        tbody.innerHTML = '<tr><td colspan="4" class="text-center py-4 text-gray-500">Chưa có lịch sử hoạt động.</td></tr>';
                    }
                    if (document.getElementById('hist-new-plate')) document.getElementById('hist-new-plate').value = plate;
                },

                loadContact: () => {
                    if (window.location.pathname !== '/contact') {
                        window.location.href = '/contact';
                        return;
                    }
                    document.title = 'Liên hệ hỗ trợ | VNBUSARCHIVE';
                    app.views.switch('contact', false);
                },

                loadVehiclePage: async (plate) => {
                    if (window.location.pathname !== `/vehicle/${encodeURIComponent(plate)}`) {
                        window.location.href = `/vehicle/${encodeURIComponent(plate)}`;
                        return;
                    }

                    app.views.switch('vehicle', false);
                    const container = document.getElementById('vehicle');
                    container.innerHTML = '<div class="text-center py-20"><i class="fa-solid fa-circle-notch fa-spin text-2xl"></i></div>';

                    try {
                        // Gọi 3 luồng: Lấy thông tin xe, Lấy ảnh, Lấy lịch sử từ DB
                        const [vehicleRes, allPhotosRes, historyRes] = await Promise.all([
                            window.sb.from('vehicles').select('*').eq('license_plate', plate).single(),
                            window.sb.from('photos').select(`*, profiles(id, username, role), vehicles(operator, route_no)`).eq('license_plate', plate).eq('status', 'approved').order('taken_at', { ascending: false }),
                            window.sb.from('vehicle_history').select('*').eq('license_plate', plate).order('display_order', { ascending: true })
                        ]);

                        const vehicle = vehicleRes.data;
                        if (!vehicle) {
                            app.ui.showAlert("Không tìm thấy thông tin cho xe này.", () => app.views.loadHome());
                            return;
                        }

                        document.title = `Hồ sơ xe ${vehicle.license_plate} | VNBUSARCHIVE`;
                        const allPhotos = allPhotosRes.data || [];
                        const topPhoto = allPhotos.length > 0 ? allPhotos.slice().sort((a, b) => (b.views || 0) - (a.views || 0))[0] : null;

                        // Render Lịch sử trực tiếp từ DB
                        let rawHistory = historyRes.data || [];
                        
                        // Parse dữ liệu cũ & Sắp xếp tự động theo ngày
                        let historyData = rawHistory.map(h => {
                            if (!h.effective_date && h.note) {
                                const dateMatch = h.note.match(/Từ ngày:\s*(\d{1,2}\/\d{1,2}\/\d{4})/i);
                                if (dateMatch) {
                                    const parts = dateMatch[1].split('/');
                                    h.effective_date = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                                    h.note = h.note.replace(dateMatch[0], '').trim();
                                }
                            }
                            return h;
                        }).sort((a, b) => new Date(a.effective_date || '1970-01-01') - new Date(b.effective_date || '1970-01-01'));

                        app.currentPlate = vehicle.license_plate;
                        app.vehicle.currentHistoryData = historyData;

                        // Tìm Tuyến & Đơn vị hiện tại (Mục cuối cùng sau khi sắp xếp = Mới nhất)
                        const specialRoutes =['Dừng hoạt động', 'Tạm thời dừng hoạt động', 'Chưa hoạt động'];
                        let currentRouteClientSide = vehicle.route_no || '';
                        let currentOpClientSide = vehicle.operator || '';

                        // Nếu tuyến gốc đang lưu 1 trong 3 trạng thái thì tạm thời xóa trắng
                        if (specialRoutes.includes(currentRouteClientSide)) {
                            currentRouteClientSide = '';
                        }

                        if (historyData.length > 0) {
                            const latest = historyData[historyData.length - 1];
                            currentOpClientSide = latest.operator || currentOpClientSide;
                            
                            // Đi ngược lịch sử từ mới nhất về cũ nhất để tìm ra "số tuyến thực sự" cuối cùng
                            for (let i = historyData.length - 1; i >= 0; i--) {
                                const hRoute = historyData[i].route;
                                if (hRoute && hRoute !== '---' && !specialRoutes.includes(hRoute)) {
                                    currentRouteClientSide = hRoute;
                                    break; // Đã tìm thấy tuyến hợp lệ gần nhất, thoát vòng lặp
                                }
                            }
                        }

                        let historyHTML = '<p class="text-xs text-gray-500">Chưa có lịch sử hoạt động.</p>';
                        if (historyData.length > 0) {
                            historyHTML = `
                                <table class="history-table">
                                    <thead><tr><th>Đơn vị</th><th>Tuyến</th><th>Ghi chú</th></tr></thead>
                                    <tbody>
                                        ${historyData.map(h => {
                                            let displayNote = h.note || '';
                                            
                                            const oldBksMatch = displayNote.match(/BKS cũ:\s*([A-Z0-9.-]+)/i);
                                            let bksHtml = '';
                                            if (oldBksMatch) {
                                                bksHtml = `<br><span class="text-[10px] bg-gray-100 px-1 rounded border">BKS cũ: ${oldBksMatch[1]}</span>`;
                                                displayNote = displayNote.replace(oldBksMatch[0], '').trim();
                                            }
                                            displayNote = displayNote.replace(/^[-,]\s*/, '').trim();

                                            return `
                                            <tr>
                                                <td class="font-bold">${h.operator}${bksHtml}</td>
                                                <td class="font-bold">${h.route || '-'}</td>
                                                <td class="text-xs text-gray-500">${displayNote}</td>
                                            </tr>`;
                                        }).join('')}
                                    </tbody>
                                </table>`;
                        }

                        // UI sửa lịch sử trang Hồ sơ Xe
                        const editHistoryUI = `
                            <div id="veh-history-edit-ui" class="hidden mt-4 bg-amber-50 p-4 border border-amber-200 rounded-lg">
                                <div class="flex justify-between items-center mb-3">
                                    <h4 class="font-bold text-sm text-amber-900">Sửa trực tiếp danh sách</h4>
                                    <span class="text-[10px] font-bold text-amber-700 bg-amber-200 px-2 py-1 rounded">Tự động sắp xếp theo ngày</span>
                                </div>
                                <div id="veh-sortable-history" class="space-y-2 mb-4"></div>
                                
                                <h4 class="font-bold text-xs text-amber-900 mt-4 mb-2 border-t border-amber-200 pt-3">Thêm mốc lịch sử mới</h4>
                                <div class="flex gap-2 flex-wrap">
                                    <input type="date" id="veh-hist-new-date" class="border border-amber-200 p-2 text-xs w-[18%] rounded bg-white text-gray-700" title="Ngày áp dụng">
                                    <input type="text" id="veh-hist-new-op" placeholder="Đơn vị vận hành" class="border border-amber-200 p-2 text-xs w-[25%] rounded bg-white">
                                    <input type="text" id="veh-hist-new-route" placeholder="Số tuyến" class="border border-amber-200 p-2 text-xs w-[15%] rounded bg-white">
                                    <input type="text" id="veh-hist-new-note" placeholder="Ghi chú (BKS cũ...)" class="border border-amber-200 p-2 text-xs flex-1 rounded bg-white">
                                    <button onclick="app.vehicle.addHistoryItem('veh-')" class="bg-green-600 text-white px-3 py-1 text-xs rounded font-bold hover:bg-green-700 transition">Thêm</button>
                                </div>
                                <div class="mt-4 pt-3 border-t border-amber-200 flex justify-end gap-3">
                                    <button onclick="app.vehicle.toggleEditHistory('veh-')" class="text-xs text-gray-500 hover:text-black font-medium">Hủy bỏ</button>
                                    <button onclick="app.vehicle.saveHistory()" class="bg-black text-white px-4 py-2 text-xs font-bold rounded-md hover:bg-gray-800 transition">Lưu dữ liệu / Gửi yêu cầu</button>
                                </div>
                            </div>
                        `;

                        // Render danh sách ảnh
                        let photosHTML = '<p class="text-xs text-gray-500">Chưa có ảnh nào cho xe này.</p>';
                        if (allPhotos.length > 0) {
                            photosHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">${allPhotos.map(p => app.views.renderPhotoCard(p)).join('')}</div>`;
                        }

                        const html = `
                            <div class="flex flex-col lg:flex-row gap-6">
                                <div class="w-full lg:w-1/3 space-y-6">
                                    ${topPhoto ? `<div class="bg-white border border-vbs-border shadow-sm rounded-lg"><img src="${app.utils.getProxiedUrl(topPhoto.url)}" class="w-full h-auto object-cover rounded-t-lg cursor-pointer" onclick="app.views.loadDetail(${topPhoto.id})"><p class="text-[10px] text-center p-1 bg-gray-50 rounded-b-lg font-bold text-gray-500">Ảnh được xem nhiều nhất</p></div>` : '<div class="aspect-video bg-gray-100 flex items-center justify-center text-gray-400 rounded-lg">Chưa có ảnh</div>'}
                                    
                                    <div class="bg-white border border-vbs-border shadow-sm rounded-lg p-4">
                                        <div class="flex justify-between items-start mb-4 pb-3 border-b">
                                            <h2 class="text-2xl font-bold uppercase text-black tracking-tight">${vehicle.license_plate}</h2>
                                            <button id="btn-vehicle-edit" onclick="app.vehicle.toggleVehiclePageEdit('${plate}')" class="text-xs text-black hover:bg-gray-100 bg-white px-3 py-1.5 border border-gray-200 rounded-md transition shadow-sm font-medium">
                                                 <i class="fa-solid fa-pen-to-square mr-1"></i> Sửa thông tin
                                            </button>
                                        </div>
                                        <div class="space-y-3">
                                            <div>
                                                <label class="text-xs text-gray-500 font-bold block mb-1 uppercase">Đơn vị vận hành</label>
                                                <input type="text" id="vehicle-edit-operator" value="${currentOpClientSide}" class="info-input p-2 border border-gray-200 rounded-md bg-gray-50 cursor-not-allowed" readonly>
                                            </div>
                                            <div>
                                                <label class="text-xs text-gray-500 font-bold block mb-1 uppercase">Tuyến hiện tại</label>
                                                <div class="relative">
                                                    <input type="text" id="vehicle-edit-route" value="${currentRouteClientSide}" autocomplete="off" class="info-input p-2 border border-gray-200 rounded-md bg-gray-50 cursor-not-allowed w-full" readonly onfocus="if(!this.readOnly) app.utils.triggerRouteSuggestion('vehicle-edit-route', 'veh-sug-route', this.value)" oninput="app.utils.triggerRouteSuggestion('vehicle-edit-route', 'veh-sug-route', this.value)">
                                                    <div id="veh-sug-route" class="suggestion-box"></div>
                                                </div>
                                            </div>
                                            <div>
                                                <label class="text-xs text-gray-500 font-bold block mb-1 uppercase">Dòng xe</label>
                                                <input type="text" id="vehicle-edit-model" value="${vehicle.model || ''}" class="info-input p-2 border border-gray-200 rounded-md bg-gray-50 cursor-not-allowed" readonly>
                                            </div>
                                            <div>
                                                <label class="text-xs text-gray-500 font-bold block mb-1 uppercase">Ghi chú chung về xe</label>
                                                <textarea id="vehicle-edit-note" rows="3" class="info-input p-2 border border-gray-200 rounded-md bg-gray-50 cursor-not-allowed" readonly>${vehicle.note || ''}</textarea>
                                            </div>
                                            <div id="vehicle-edit-actions" class="hidden text-right pt-2 border-t">
                                                <button id="btn-vehicle-save" onclick="app.vehicle.saveVehiclePageChanges('${plate}')" class="bg-black text-white text-xs font-bold px-4 py-2 rounded-md hover:bg-gray-800 transition">Gửi yêu cầu</button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div class="w-full lg:w-2/3 space-y-6">
                                    <div class="bg-white border border-vbs-border shadow-sm rounded-lg">
                                        <div class="bg-gray-50 px-4 py-3 border-b border-vbs-border font-bold text-sm text-black uppercase flex justify-between items-center">
                                            <span>Lịch sử hoạt động</span>
                                            <button onclick="app.vehicle.toggleEditHistory('veh-')" class="text-[10px] bg-white border border-gray-200 text-black px-2 py-1 rounded hover:bg-gray-100 transition shadow-sm"><i class="fa-solid fa-pen"></i> Sửa Lịch Sử</button>
                                        </div>
                                        <div class="p-4">
                                            ${historyHTML}
                                            ${editHistoryUI}
                                        </div>
                                    </div>
                                    
                                    <div>
                                        <h3 class="font-bold text-lg mb-3 tracking-tight text-black uppercase">Thư viện ảnh (${allPhotos.length})</h3>
                                        ${photosHTML}
                                    </div>
                                </div>
                            </div>
                        `;
                        container.innerHTML = html;

                    } catch (err) {
                        console.error("Lỗi khi tải trang xe:", err);
                        container.innerHTML = `<p class="text-center text-red-500 p-10">Đã xảy ra lỗi: ${err.message}</p>`;
                    }
                },

            },

            edit: {
                isEditing: false,
                toggleInlineEdit: () => {
                    // ... (rest of the code remains the same)
                    if (!app.user) return app.auth.check();

                    const formInputs = document.querySelectorAll('#inline-edit-form .info-input');
                    const actions = document.getElementById('edit-actions');
                    const notice = document.getElementById('edit-mode-notice');
                    const noticeText = document.getElementById('edit-notice-text');
                    const btnLabel = document.getElementById('btn-edit-label');
                    const btnSave = document.getElementById('btn-save-inline');

                    app.edit.isEditing = !app.edit.isEditing;

                    if (app.edit.isEditing) {
                        formInputs.forEach(input => {
                            if (input.tagName === 'SELECT') {
                                input.disabled = false;
                            } else {
                                if (input.id !== 'info-plate') input.readOnly = false;
                            }
                        });

                        actions.classList.remove('hidden');
                        notice.classList.remove('hidden');
                        btnLabel.innerText = "Đang sửa...";

                        if (app.role === 'admin' || app.role === 'manager') {
                            noticeText.innerText = "ADMIN MODE: Bạn đang sửa trực tiếp vào cơ sở dữ liệu.";
                            btnSave.innerText = "Lưu ngay lập tức";
                            document.getElementById('info-plate').readOnly = false;
                        } else {
                            noticeText.innerText = "Bạn đang ở chế độ chỉnh sửa. Thay đổi sẽ được gửi yêu cầu duyệt (Trừ ngày chụp).";
                            btnSave.innerText = "Gửi yêu cầu";
                        }
                    } else {
                        app.edit.cancel();
                    }
                },
                cancel: () => {
                    const formInputs = document.querySelectorAll('#inline-edit-form .info-input');
                    formInputs.forEach(input => {
                        if (input.tagName === 'SELECT') input.disabled = true;
                        else input.readOnly = true;
                    });

                    document.getElementById('edit-actions').classList.add('hidden');
                    document.getElementById('edit-mode-notice').classList.add('hidden');
                    document.getElementById('btn-edit-label').innerText = "Sửa thông tin";
                    app.edit.isEditing = false;
                },
                submitInline: async (e) => {
                    e.preventDefault();
                    if (!app.user) return;

                    const btn = document.getElementById('btn-save-inline');
                    const originalText = btn.innerText;
                    btn.innerText = "Đang xử lý..."; btn.disabled = true;

                    const payload = {
                        license_plate: document.getElementById('info-plate').value.replace(/[^A-Z0-9-]/gi, '').toUpperCase(),
                        operator: document.getElementById('info-operator').value,
                        type: document.getElementById('info-type').value,
                        route: document.getElementById('info-route').value,
                        model: document.getElementById('info-model').value,
                        location: document.getElementById('info-location').value,
                        note: document.getElementById('info-note').value,
                        taken_at: document.getElementById('info-date').value
                    };

                    if (!payload.license_plate || !payload.operator || !payload.type || !payload.route || !payload.model || !payload.location) {
                        app.ui.showAlert("Vui lòng nhập đầy đủ thông tin (trừ ghi chú)!");
                        btn.innerText = originalText; btn.disabled = false;
                        return;
                    }

                    try {
                        // Snapshot trước khi admin/manager cập nhật trực tiếp.
                        // Dùng để ghi log audit chính xác "trước/sau".
                        const beforeSnapshot = {
                            photo_id: app.currentPhoto.id,
                            taken_at: app.currentPhoto.taken_at,
                            license_plate: app.currentPhoto.license_plate,
                            location: app.currentPhoto.location,
                            note: app.currentPhoto.note,
                            operator: app.currentVehicle?.operator,
                            type: app.currentVehicle?.type,
                            route_no: app.currentVehicle?.route_no,
                            model: app.currentVehicle?.model
                        };
                        const takenAtChanged = !!(payload.taken_at && payload.taken_at !== app.currentPhoto.taken_at);

                        if (app.user.id === app.currentPhoto.uploader_id || app.role === 'admin' || app.role === 'manager') {
                            if (takenAtChanged) {
                                await window.sb.from('photos').update({ taken_at: payload.taken_at }).eq('id', app.currentPhoto.id);
                                app.currentPhoto.taken_at = payload.taken_at;
                            }
                        }

                        if (app.role === 'admin' || app.role === 'manager') {
                            const { error: vError } = await window.sb.from('vehicles').upsert({
                                license_plate: payload.license_plate,
                                operator: payload.operator,
                                type: payload.type,
                                route_no: payload.route,
                                model: payload.model
                            }, { onConflict: 'license_plate' });

                            if (vError) throw vError;

                            const { error: pError } = await window.sb.from('photos').update({
                                license_plate: payload.license_plate,
                                location: payload.location,
                                note: payload.note
                            }).eq('id', app.currentPhoto.id);

                            if (pError) throw pError;

                            const afterSnapshot = {
                                photo_id: app.currentPhoto.id,
                                taken_at: takenAtChanged ? payload.taken_at : beforeSnapshot.taken_at,
                                license_plate: payload.license_plate,
                                location: payload.location,
                                note: payload.note,
                                operator: payload.operator,
                                type: payload.type,
                                route_no: payload.route,
                                model: payload.model
                            };

                            // Ghi log audit cho hành động "sửa thông tin ảnh lưu trực tiếp".
                            app.admin.logAction(
                                'update_photo_info_direct',
                                app.currentPhoto.id,
                                { taken_at_changed: takenAtChanged, before: beforeSnapshot, after: afterSnapshot }
                            );

                            app.ui.showAlert("Đã cập nhật dữ liệu thành công!");

                            if (beforeSnapshot.license_plate !== payload.license_plate) {
                                await app.vehicle.cleanupVehicle(beforeSnapshot.license_plate);
                            }

                            app.currentPhoto.license_plate = payload.license_plate;
                            app.currentPhoto.location = payload.location;
                            app.currentPhoto.note = payload.note;
                            if (app.currentVehicle) {
                                app.currentVehicle.operator = payload.operator;
                                app.currentVehicle.type = payload.type;
                                app.currentVehicle.route_no = payload.route;
                                app.currentVehicle.model = payload.model;
                            }

                            document.getElementById('detail-title').innerText = `${payload.license_plate} - ${payload.operator}`;
                            document.getElementById('crumb-model').innerText = payload.license_plate;
                            document.getElementById('info-plate').value = payload.license_plate;

                            app.edit.cancel();
                        } else {
                            const reqData = {
                                requester_id: app.user.id,
                                license_plate: payload.license_plate,
                                new_data: {
                                    ...payload,
                                    request_type: 'update_vehicle_info',
                                    photo_id: app.currentPhoto.id
                                },
                                status: 'pending'
                            };

                            const { data, error } = await window.sb.from('edit_requests').insert(reqData).select().single();
                            if (error) throw error;

                            app.ui.showAlert("Yêu cầu chỉnh sửa đã được gửi và đang chờ Admin duyệt (Ngày chụp đã được cập nhật ngay nếu bạn là người đăng).");
                            app.edit.cancel();
                        }
                    } catch (err) {
                        app.ui.showAlert("Lỗi: " + err.message);
                        console.error(err);
                    } finally {
                        btn.innerText = originalText; btn.disabled = false;
                    }
                }
            },

            admin: {
                adminInterval: null,

                logAction: async (actionType, targetId, details) => {
                    if (!app.user) return;
                    try {
                        await window.sb.from('admin_audit_logs').insert({
                            admin_id: app.user.id,
                            action_type: actionType,
                            target_id: targetId,
                            details: details
                        });
                    } catch (e) { console.error("Lỗi ghi log:", e); }
                },

                checkNotification: async () => {
                    if (app.role !== 'admin' && app.role !== 'manager') return;

                    const total = await app.admin.refreshCounts();

                    const iconEl = document.getElementById('nav-admin-icon');
                    if (app.admin.adminInterval) clearInterval(app.admin.adminInterval);
                    iconEl.className = "fa-solid fa-shield-halved md:mr-1";

                    if (total > 0) {
                        let showNumber = false;
                        app.admin.adminInterval = setInterval(() => {
                            showNumber = !showNumber;
                            if (showNumber) {
                                const num = total > 9 ? 9 : total;
                                iconEl.className = `fa-solid fa-${num} md:mr-1`;
                            } else {
                                iconEl.className = "fa-solid fa-shield-halved md:mr-1";
                            }
                        }, 3000);
                    }
                },

                refreshCounts: async () => {
                    try {
                        const { count: pCount } = await window.sb.from('photos').select('*', { count: 'exact', head: true }).eq('status', 'pending');
                        const { data: reqs } = await window.sb.from('edit_requests').select('new_data').eq('status', 'pending');

                        let editCount = 0;
                        let delCount = 0;
                        if (reqs) {
                            reqs.forEach(r => {
                                if (r.new_data.request_type === 'delete_photo') delCount++;
                                else editCount++;
                            });
                        }

                        document.getElementById('count-photos').innerText = pCount || 0;
                        document.getElementById('count-requests').innerText = editCount;
                        document.getElementById('count-delete').innerText = delCount;

                        return (pCount || 0) + editCount + delCount;
                    } catch (err) { console.error("Lỗi đếm:", err); return 0; }
                },

                openZoom: (url) => {
                    const modal = document.getElementById('admin-zoom-modal');
                    const img = document.getElementById('admin-zoom-img');
                    img.src = url;
                    img.classList.remove('zoom-img-active');
                    modal.classList.remove('hidden');
                    app.ui.lockScroll();
                    img.classList.remove('modal-content-leave');
                    img.classList.add('modal-content-enter');
                },

                closeZoom: () => {
                    const modal = document.getElementById('admin-zoom-modal');
                    const img = document.getElementById('admin-zoom-img');
                    img.classList.remove('modal-content-enter');
                    img.classList.add('modal-content-leave');
                    setTimeout(() => {
                        modal.classList.add('hidden');
                        img.src = "";
                        img.classList.remove('modal-content-leave');
                        app.ui.unlockScroll();
                    }, 200);
                },

                loadTab: async (tab) => {
                    app.adminTab = tab;
                    app.admin.refreshCounts().then(total => app.admin.checkNotification());

                    const content = document.getElementById('admin-content');
                    content.innerHTML = '<p class="text-gray-500 italic p-4">Đang tải...</p>';

                    document.getElementById('adm-tab-photos').className = tab === 'photos' ? "px-5 py-2 bg-black text-white font-bold rounded-md text-sm shadow-sm transition" : "px-5 py-2 bg-white border border-gray-300 text-gray-600 font-bold rounded-md text-sm hover:bg-gray-50 transition";
                    document.getElementById('adm-tab-requests').className = tab === 'requests' ? "px-5 py-2 bg-black text-white font-bold rounded-md text-sm shadow-sm transition" : "px-5 py-2 bg-white border border-gray-300 text-gray-600 font-bold rounded-md text-sm hover:bg-gray-50 transition";
                    document.getElementById('adm-tab-delete').className = tab === 'delete' ? "px-5 py-2 bg-black text-white font-bold rounded-md text-sm shadow-sm transition" : "px-5 py-2 bg-white border border-gray-300 text-gray-600 font-bold rounded-md text-sm hover:bg-gray-50 transition";

                    try {
                        if (tab === 'photos') {
                            const { data: photos, error } = await window.sb.from('photos').select('*, profiles(username), vehicles(*)').eq('status', 'pending');
                            if (error) throw error;
                            if (!photos || photos.length === 0) { content.innerHTML = '<p class="p-4">Không có ảnh nào chờ duyệt.</p>'; return; }

                            content.innerHTML = photos.map(p => {
                                const op = app.utils.cleanText(p.vehicles?.operator);
                                const type = p.vehicles?.type || 'bus';
                                const route = app.utils.cleanText(p.vehicles?.route_no);
                                const model = app.utils.cleanText(p.vehicles?.model);
                                const location = app.utils.cleanText(p.location);
                                const note = app.utils.cleanText(p.note);
                                const safeUsername = app.utils.cleanText(p.profiles?.username || 'Ẩn danh');
                                const safePlate = app.utils.cleanText(p.license_plate);

                                return `
                                <div class="admin-card overflow-visible">
                                    <div class="admin-card-header">
                                        <span class="font-bold text-sm">${safePlate}</span>
                                        <span class="text-xs text-gray-500">${safeUsername}</span>
                                    </div>
                                    <div class="relative h-40 bg-gray-200">
                                        <img loading="lazy" src="${app.utils.getProxiedUrl(p.url)}" class="w-full h-full object-cover">
                                        <button onclick="app.admin.openZoom('${app.utils.getProxiedUrl(p.url)}')" class="absolute top-2 right-2 bg-black/50 text-white w-8 h-8 rounded hover:bg-black flex items-center justify-center transition" title="Soi ảnh"><i class="fa-solid fa-expand"></i></button>
                                    </div>
                                    <div class="admin-card-body">
                                        <p class="text-[10px] text-gray-500 mb-2"><b>Ngày chụp:</b> ${p.taken_at ? p.taken_at.split('T')[0] : 'Không rõ'} | <b>Camera:</b> ${p.camera_model}</p>
                                        <div class="grid grid-cols-2 gap-2 mb-2">
                                            <div><span class="admin-label">Biển số</span><input type="text" id="adm-p-plate-${p.id}" value="${safePlate}" class="admin-input uppercase"></div>
                                            <div>
                                                <span class="admin-label">Đơn vị</span>
                                                <div class="relative">
                                                    <input type="text" id="adm-p-op-${p.id}" value="${op}" class="admin-input" autocomplete="off" oninput="app.utils.triggerSuggestion('adm-p-op-${p.id}', 'adm-sug-op-${p.id}', this.value, 'operator')">
                                                    <div id="adm-sug-op-${p.id}" class="suggestion-box"></div>
                                                </div>
                                            </div>
                                            <div><span class="admin-label">Loại xe</span><select id="adm-p-type-${p.id}" class="admin-input"><option value="bus" ${type === 'bus' ? 'selected' : ''}>Xe buýt</option><option value="coach" ${type === 'coach' ? 'selected' : ''}>Xe khách</option></select></div>
                                            <div>
                                                <span class="admin-label">Tuyến</span>
                                                <div class="relative">
                                                    <input type="text" id="adm-p-route-${p.id}" value="${route}" class="admin-input" autocomplete="off" onfocus="app.utils.triggerRouteSuggestion('adm-p-route-${p.id}', 'adm-sug-route-${p.id}', this.value)" oninput="app.utils.triggerRouteSuggestion('adm-p-route-${p.id}', 'adm-sug-route-${p.id}', this.value)">
                                                    <div id="adm-sug-route-${p.id}" class="suggestion-box"></div>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="grid grid-cols-2 gap-2 mb-2">
                                            <div>
                                                <span class="admin-label">Model</span>
                                                <div class="relative">
                                                    <input type="text" id="adm-p-model-${p.id}" value="${model}" class="admin-input" autocomplete="off" oninput="app.utils.triggerSuggestion('adm-p-model-${p.id}', 'adm-sug-model-${p.id}', this.value, 'model')">
                                                    <div id="adm-sug-model-${p.id}" class="suggestion-box"></div>
                                                </div>
                                            </div>
                                            <div><span class="admin-label">Vị trí</span><input type="text" id="adm-p-location-${p.id}" value="${location}" class="admin-input"></div>
                                        </div>
                                        <div><span class="admin-label">Ghi chú</span><textarea id="adm-p-note-${p.id}" rows="2" class="admin-input">${note}</textarea></div>
                                        ${(() => {
                                        const isOwnPhoto = p.uploader_id === app.user.id;
                                        const canApprove = !isOwnPhoto || app.role === 'manager';
                                        const canDeny = !isOwnPhoto || app.role === 'manager'; // Admin cũng được từ chối, trừ ảnh của chính mình

                                        let actionButtons = '<div class="flex gap-2 mt-2">';
                                        
                                        if (canApprove) {
                                            actionButtons += `<button onclick="app.admin.approvePhoto('${p.id}', '${p.uploader_id}', this)" class="flex-1 bg-green-600 text-white py-1.5 text-xs font-bold rounded hover:bg-green-700">DUYỆT</button>`;
                                        } else {
                                            actionButtons += `<div class="flex-1 bg-gray-100 text-gray-400 py-1.5 text-xs font-bold rounded text-center border border-gray-200 cursor-not-allowed">
                                                <i class="fa-solid fa-lock mr-1"></i> Không thể tự duyệt
                                            </div>`;
                                        }

                                        if (canDeny) {
                                            actionButtons += `<button onclick="app.admin.denyPhoto('${p.id}', '${p.uploader_id}', this)" class="flex-1 bg-red-600 text-white py-1.5 text-xs font-bold rounded hover:bg-red-700">TỪ CHỐI</button>`;
                                        }

                                        actionButtons += '</div>';
                                        return actionButtons;
                                    })()}
                                    </div>
                                </div>`
                            }).join('');
                        } else if (tab === 'delete') {
                            let html = '';
                            
                            // Chỉ Manager mới thấy khung xóa trực tiếp
                            if (app.role === 'manager') {
                                html += `
                                <div class="col-span-full mb-6 p-5 bg-red-50 border border-red-200 rounded-lg shadow-sm">
                                    <h3 class="font-bold text-sm mb-3 text-red-700 uppercase"><i class="fa-solid fa-triangle-exclamation"></i> Manager Xóa ảnh trực tiếp</h3>
                                    <div class="flex flex-col md:flex-row gap-3">
                                        <input type="text" id="adm-direct-delete-id" placeholder="ID ảnh hoặc Link ảnh..." class="flex-1 border border-red-200 p-2.5 text-sm rounded-md outline-none focus:ring-2 focus:ring-red-500">
                                        <input type="text" id="adm-direct-delete-reason" placeholder="Lý do xóa..." class="flex-1 border border-red-200 p-2.5 text-sm rounded-md outline-none focus:ring-2 focus:ring-red-500">
                                        <button onclick="app.admin.directDeleteInput(this)" class="bg-red-600 text-white px-6 py-2.5 font-bold rounded-md hover:bg-red-700 transition whitespace-nowrap">Xóa Ngay</button>
                                    </div>
                                </div>
                                `;
                            }
                            
                            html += '<div class="col-span-full"><h3 class="font-bold text-sm mb-3 uppercase border-b pb-2">Danh sách user yêu cầu xóa</h3></div>';

                            let { data: reqs, error } = await window.sb.from('edit_requests').select('*').eq('status', 'pending');
                            if (error) throw error;

                            const deleteReqs = reqs ? reqs.filter(r => r.new_data.request_type === 'delete_photo') : [];

                            if (!deleteReqs || deleteReqs.length === 0) {
                                content.innerHTML = html + '<p class="col-span-full p-4">Không có yêu cầu xóa nào.</p>';
                                return;
                            }

                            const photoIds = deleteReqs.map(r => r.new_data.photo_id);
                            const { data: photos } = await window.sb.from('photos').select('id, url, license_plate').in('id', photoIds);
                            const photoMap = {}; if (photos) photos.forEach(p => photoMap[p.id] = p);

                            const userIds = [...new Set(deleteReqs.map(r => r.requester_id))];
                            const { data: users } = await window.sb.from('profiles').select('id, username').in('id', userIds);
                            const userMap = {}; if (users) users.forEach(u => userMap[u.id] = u.username);

                            html += deleteReqs.map(req => {
                                const photo = photoMap[req.new_data.photo_id];
                                const username = app.utils.cleanText(userMap[req.requester_id] || 'Ẩn danh');
                                const userReason = app.utils.cleanText(req.new_data.reason || 'Không có lý do');

                                return `
                                <div class="admin-card overflow-visible">
                                    <div class="admin-card-header bg-red-50">
                                        <span class="font-bold text-xs uppercase text-red-600">YÊU CẦU XÓA</span>
                                        <span class="text-xs text-gray-500">${username}</span>
                                    </div>
                                    <div class="relative h-32 bg-gray-200">
                                        <img loading="lazy" src="${app.utils.getProxiedUrl(photo?.url)}" class="w-full h-full object-cover">
                                        <button onclick="app.admin.openZoom('${app.utils.getProxiedUrl(photo?.url)}')" class="absolute top-2 right-2 bg-black/50 text-white w-8 h-8 rounded hover:bg-black flex items-center justify-center transition" title="Soi ảnh"><i class="fa-solid fa-expand"></i></button>
                                    </div>
                                    <div class="admin-card-body text-xs">
                                        <p class="font-bold text-sm mb-1">${photo?.license_plate || 'Đã mất dữ liệu'}</p>
                                        <div class="mb-3 mt-2"><span class="admin-label">Lý do user nhập:</span><p class="bg-gray-50 p-2 border rounded text-red-700 italic">"${userReason}"</p></div>
                                        <div class="flex gap-2 mt-3">
                                            <button onclick="app.admin.approveDeleteReq('${req.id}', '${req.new_data.photo_id}', '${req.requester_id}', '${userReason}', this)" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">DUYỆT XÓA</button>
                                            <button onclick="app.admin.denyReq('${req.id}', this)" class="flex-1 bg-gray-600 text-white py-1.5 font-bold rounded hover:bg-gray-700">TỪ CHỐI</button>
                                        </div>
                                    </div>
                                </div>`
                            }).join('');

                            content.innerHTML = html;
                        } else {
                            let { data: reqs, error } = await window.sb.from('edit_requests').select('*').eq('status', 'pending');
                            if (error) throw error;
                            if (!reqs || reqs.length === 0) { content.innerHTML = '<p class="p-4">Không có yêu cầu nào.</p>'; return; }

                            const userIds = [...new Set(reqs.map(r => r.requester_id))];
                            const { data: users } = await window.sb.from('profiles').select('id, username').in('id', userIds);
                            const userMap = {}; if (users) users.forEach(u => userMap[u.id] = u.username);

                            const plates = reqs.map(r => r.license_plate);
                            const { data: curVehicles } = await window.sb.from('vehicles').select('*').in('license_plate', plates);
                            const vMap = {}; if (curVehicles) curVehicles.forEach(v => vMap[v.license_plate] = v);

                            content.innerHTML = reqs.map(r => {
                                const d = r.new_data;
                                const type = d.request_type || 'Unknown';
                                const username = userMap[r.requester_id] || 'Ẩn danh';
                                const curV = vMap[r.license_plate] || {};

                                if (type === 'update_vehicle_info') {
                                    const tagNew = '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>';
                                    return `
                                    <div class="admin-card overflow-visible">
                                        <div class="admin-card-header"><span class="font-bold text-xs uppercase text-blue-600">SỬA THÔNG TIN</span><span class="text-xs text-gray-500">${app.utils.cleanText(username)}</span></div>
                                        <div class="admin-card-body text-xs">
                                            <div class="grid grid-cols-2 gap-2 mb-2">
                                                <div><span class="admin-label">BKS ${d.license_plate !== curV.license_plate ? tagNew : ''}</span><input type="text" id="req-plate-${r.id}" value="${app.utils.escapeAttr(d.license_plate)}" class="admin-input font-bold uppercase"></div>
                                                <div>
                                                    <span class="admin-label">Đơn vị ${d.operator !== curV.operator ? tagNew : ''}</span>
                                                    <div class="relative">
                                                        <input type="text" id="req-op-${r.id}" value="${app.utils.escapeAttr(d.operator)}" class="admin-input" oninput="app.utils.triggerSuggestion('req-op-${r.id}', 'req-sug-op-${r.id}', this.value, 'operator')">
                                                        <div id="req-sug-op-${r.id}" class="suggestion-box"></div>
                                                    </div>
                                                </div>
                                                <div>
                                                    <span class="admin-label">Model ${d.model !== curV.model ? tagNew : ''}</span>
                                                    <div class="relative">
                                                        <input type="text" id="req-model-${r.id}" value="${app.utils.escapeAttr(d.model || '')}" class="admin-input" oninput="app.utils.triggerSuggestion('req-model-${r.id}', 'req-sug-model-${r.id}', this.value, 'model')">
                                                        <div id="req-sug-model-${r.id}" class="suggestion-box"></div>
                                                    </div>
                                                </div>
                                                <div>
                                                    <span class="admin-label">Tuyến ${d.route !== curV.route_no ? tagNew : ''}</span>
                                                    <div class="relative">
                                                        <input type="text" id="req-route-${r.id}" value="${app.utils.escapeAttr(d.route || '')}" class="admin-input" autocomplete="off" onfocus="app.utils.triggerRouteSuggestion('req-route-${r.id}', 'req-sug-route-${r.id}', this.value)" oninput="app.utils.triggerRouteSuggestion('req-route-${r.id}', 'req-sug-route-${r.id}', this.value)">
                                                        <div id="req-sug-route-${r.id}" class="suggestion-box"></div>
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="mb-2"><span class="admin-label">Loại xe ${d.type !== curV.type ? tagNew : ''}</span><select id="req-type-${r.id}" class="admin-input"><option value="bus" ${d.type === 'bus' ? 'selected' : ''}>Xe buýt</option><option value="coach" ${d.type === 'coach' ? 'selected' : ''}>Xe khách</option></select></div>
                                            <div class="mb-2"><span class="admin-label">Vị trí (Chỉ cập nhật ảnh này)</span><input type="text" id="req-loc-${r.id}" value="${app.utils.escapeAttr(d.location || '')}" class="admin-input"></div>
                                            <div class="mb-2"><span class="admin-label">Note (Chỉ cập nhật ảnh này)</span><textarea id="req-note-${r.id}" class="admin-input">${app.utils.cleanText(d.note || '')}</textarea></div>
                                            
                                            <div class="flex gap-2 mt-3">
                                                <button onclick="app.admin.approveReq('${r.id}', this, 'info')" class="flex-1 bg-green-600 text-white py-1.5 font-bold rounded hover:bg-green-700">DUYỆT</button>
                                                <button onclick="app.admin.denyReq('${r.id}', this)" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">HỦY</button>
                                            </div>
                                        </div>
                                    </div>`;
                                } else if (type === 'update_history') {
                                    let details = `<p class="mb-2 font-bold text-red-500">[MỚI] Cập nhật ${d.history_items.length} mục lịch sử:</p>`;
                                    d.history_items.forEach(h => { details += `<p class="pl-2 border-l-2 border-gray-300 mb-1">- ${h.operator} (${h.route})</p>`; });
                                    return `
                                    <div class="admin-card">
                                        <div class="admin-card-header"><span class="font-bold text-xs uppercase text-amber-600">SỬA LỊCH SỬ XE: ${r.license_plate}</span><span class="text-xs text-gray-500">${username}</span></div>
                                        <div class="admin-card-body text-xs">
                                            <div class="mb-3 scroll-y max-h-40 overflow-auto">${details}</div>
                                            <div class="flex gap-2">
                                                <button onclick="app.admin.approveReq('${r.id}', this, 'history')" class="flex-1 bg-green-600 text-white py-1.5 font-bold rounded hover:bg-green-700">DUYỆT</button>
                                                <button onclick="app.admin.denyReq('${r.id}', this)" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">HỦY</button>
                                            </div>
                                        </div>
                                    </div>`;
                                }
                            }).join('');
                        }
                    } catch (err) {
                        content.innerHTML = `<p class="p-4 text-red-500 font-bold">Không thể tải dữ liệu: ${err.message}</p>`;
                    }
                },
                approvePhoto: async (id, uploaderId, btn) => {
                    if (app.user.id === uploaderId && app.role !== 'manager') {
                        return app.ui.showAlert("Bạn không thể tự duyệt ảnh của mình!");
                    }
                    btn.innerText = "Đang xử lý..."; btn.disabled = true; btn.classList.add('btn-loading');
                    try {
                        const plate = document.getElementById(`adm-p-plate-${id}`).value.trim();
                        const op = document.getElementById(`adm-p-op-${id}`).value.trim();
                        const type = document.getElementById(`adm-p-type-${id}`).value;
                        const route = document.getElementById(`adm-p-route-${id}`).value.trim();
                        const model = document.getElementById(`adm-p-model-${id}`).value.trim();
                        const location = document.getElementById(`adm-p-location-${id}`).value.trim();
                        const note = document.getElementById(`adm-p-note-${id}`).value.trim();

                        const { error: vError } = await window.sb.from('vehicles')
                            .upsert({ license_plate: plate, operator: op, type: type, route_no: route, model: model }, { onConflict: 'license_plate' });
                        if (vError) throw vError;

                        await window.sb.from('photos').update({ license_plate: plate, note: note, location: location, status: 'approved' }).eq('id', id);

                        // Get photo data for taken_at
                        const { data: photoData } = await window.sb.from('photos').select('taken_at').eq('id', id).single();
                        const photo = photoData || {};

                        // TỰ ĐỘNG HÓA LỊCH SỬ (THEO TAKEN_AT LƯU VÀO EFFECTIVE_DATE)
                        const specialRoutes =['Dừng hoạt động', 'Tạm thời dừng hoạt động', 'Chưa hoạt động'];
                        const isSpecialRoute = specialRoutes.includes(route);

                        if (!isSpecialRoute) {
                            const { data: currentHistory } = await window.sb.from('vehicle_history')
                                .select('*').eq('license_plate', plate).order('effective_date', { ascending: false }).limit(1);

                            const latestHist = currentHistory && currentHistory.length > 0 ? currentHistory[0] : null;
                            const takenDateObj = photo.taken_at ? new Date(photo.taken_at) : new Date();
                            const takenDateString = takenDateObj.toISOString().split('T')[0]; // Format YYYY-MM-DD

                            if (!latestHist || latestHist.operator !== op || latestHist.route !== route) {
                                const { count } = await window.sb.from('vehicle_history').select('*', { count: 'exact', head: true }).eq('license_plate', plate);
                                await window.sb.from('vehicle_history').insert({
                                    license_plate: plate, operator: op, route: route,
                                    display_order: count || 0,
                                    effective_date: takenDateString
                                });
                            } else {
                                // Cùng tuyến, cùng đơn vị -> Ưu tiên giữ ngày đầu tiên (cũ nhất)
                                const oldDateObj = latestHist.effective_date ? new Date(latestHist.effective_date) : new Date();
                                if (takenDateObj < oldDateObj || !latestHist.effective_date) {
                                    await window.sb.from('vehicle_history').update({
                                        effective_date: takenDateString
                                    }).eq('id', latestHist.id);
                                }
                            }
                        }

                        await app.notifications.add(uploaderId, `Ảnh ${plate} của bạn đã được duyệt.`);
                        app.admin.logAction('approve_photo', id, { plate: plate, operator: op });
                        app.admin.loadTab('photos');
                    } catch (err) {
                        app.ui.showAlert("Lỗi: " + err.message);
                    } finally {
                        btn.innerText = "DUYỆT"; btn.disabled = false; btn.classList.remove('btn-loading');
                    }
                },
                denyPhoto: async (id, uploaderId, btn) => {
                    if (app.role !== 'manager' && app.role !== 'admin') {
                        return app.ui.showAlert("Chỉ Admin/Manager mới có quyền từ chối ảnh!");
                    }
                    if (app.user.id === uploaderId && app.role !== 'manager') {
                        return app.ui.showAlert("Bạn không thể tự từ chối ảnh của chính mình!");
                    }
                    app.ui.showDenyPrompt("Từ chối ảnh", (reason) => {
                        if (!reason.trim()) {
                            app.ui.showAlert("Bắt buộc phải nhập lý do!");
                            return;
                        }

                        btn.innerText = "Đang xử lý..."; btn.disabled = true; btn.classList.add('btn-loading');
                        (async () => {
                            try {
                                await window.sb.from('photos').update({ status: 'denied', denial_reason: reason }).eq('id', id);

                                const plate = document.getElementById(`adm-p-plate-${id}`).value.trim();
                                await app.vehicle.cleanupVehicle(plate);

                                await app.notifications.add(uploaderId, `Ảnh ${plate} của bạn đã bị từ chối với lý do: ${reason}`);
                                app.admin.logAction('deny_photo', id, { plate: plate, reason: reason });

                                app.admin.loadTab('photos');
                            }
                            catch (err) { app.ui.showAlert("Lỗi: " + err.message); } finally { btn.innerText = "TỪ CHỐI"; btn.disabled = false; btn.classList.remove('btn-loading'); }
                        })();
                    });
                },
                approveReq: async (id, btn, reqType = 'info') => {
                    btn.innerText = "Đang xử lý..."; btn.disabled = true; btn.classList.add('btn-loading');
                    try {
                        const { data: req } = await window.sb.from('edit_requests').select('*').eq('id', id).single();

                        if (reqType === 'info') {
                            const plate = document.getElementById(`req-plate-${id}`).value;
                            const op = document.getElementById(`req-op-${id}`).value;
                            const type = document.getElementById(`req-type-${id}`).value;
                            const route = document.getElementById(`req-route-${id}`).value;
                            const model = document.getElementById(`req-model-${id}`).value;
                            const loc = document.getElementById(`req-loc-${id}`).value;
                            const note = document.getElementById(`req-note-${id}`).value;

                            const { error: vError } = await window.sb.from('vehicles').upsert({
                                license_plate: plate, operator: op, type: type, route_no: route, model: model
                            }, { onConflict: 'license_plate' });
                            if (vError) throw vError;

                            if (req.new_data.photo_id) {
                                const { error: pError } = await window.sb.from('photos').update({
                                    license_plate: plate, note: note, location: loc
                                }).eq('id', req.new_data.photo_id);
                                if (pError) throw pError;
                            }

                            if (req.license_plate !== plate) {
                                await app.vehicle.cleanupVehicle(req.license_plate);
                            }
                        }
                        // --- THÊM LOGIC MỚI ĐỂ DUYỆT THÔNG TIN TỪ TRANG XE ---
                        else if (req.new_data.request_type === 'update_vehicle_details') {
                            const d = req.new_data;
                            const { error } = await window.sb.from('vehicles')
                                .update({ operator: d.operator, model: d.model, note: d.note })
                                .eq('license_plate', req.license_plate);
                            if (error) throw error;
                        }
                        // --------------------------------------------------------
                        else {
                            // History request
                            const d = req.new_data;
                            await window.sb.from('vehicle_history').delete().eq('license_plate', req.license_plate);
                            if (d.history_items && d.history_items.length > 0) {
                                const newItems = d.history_items.map((item, index) => ({
                                    license_plate: req.license_plate, 
                                    operator: item.operator, 
                                    route: item.route, 
                                    note: item.note, 
                                    effective_date: item.effective_date || null,
                                    display_order: index
                                }));
                                await window.sb.from('vehicle_history').insert(newItems);
                            }
                        }
                        await window.sb.from('edit_requests').update({ status: 'approved' }).eq('id', id);
                        await app.notifications.add(req.requester_id, `Yêu cầu chỉnh sửa cho xe ${req.license_plate} đã được duyệt.`);
                        app.admin.logAction('approve_edit_req', id, { req_type: reqType, plate: req.license_plate });
                        app.admin.loadTab('requests');
                    } catch (err) { app.ui.showAlert("Lỗi: " + err.message); } finally { btn.innerText = "DUYỆT"; btn.disabled = false; btn.classList.remove('btn-loading'); }
                },
                directDeleteInput: async (btn) => {
                    if (app.role !== 'manager') return app.ui.showAlert("Chỉ Manager mới có quyền sử dụng tính năng này!");
                    const input = document.getElementById('adm-direct-delete-id').value.trim();
                    const reason = document.getElementById('adm-direct-delete-reason').value.trim();

                    if (!input || !reason) return app.ui.showAlert("Vui lòng nhập đủ ID (hoặc Link) ảnh và Lý do xóa!");

                    let photoId = input;
                    if (input.includes('/photo/')) {
                        try { photoId = input.split('/photo/')[1].split('?')[0].split('/')[0]; }
                        catch (e) { return app.ui.showAlert("Link không hợp lệ!"); }
                    }

                    const originalText = btn.innerText;
                    btn.innerText = "Đang xóa..."; btn.disabled = true;

                    try {
                        const { data: p, error: errFetch } = await window.sb.from('photos').select('id, uploader_id, license_plate').eq('id', photoId).single();
                        if (errFetch || !p) return app.ui.showAlert("Không tìm thấy ảnh với ID này trong hệ thống!");

                        await window.sb.from('photos').update({ status: 'denied', denial_reason: reason }).eq('id', p.id);
                        await app.vehicle.cleanupVehicle(p.license_plate);

                        await app.notifications.add(p.uploader_id, `Ảnh ${p.license_plate} của bạn đã bị Admin xóa. Lý do: ${reason}`);
                        app.admin.logAction('direct_delete', photoId, { plate: p.license_plate, reason: reason });

                        app.ui.showAlert("Đã xóa ảnh thành công!");
                        document.getElementById('adm-direct-delete-id').value = '';
                        document.getElementById('adm-direct-delete-reason').value = '';
                    } catch (e) { app.ui.showAlert("Lỗi: " + e.message); }
                    finally { btn.innerText = originalText; btn.disabled = false; }
                },

                approveDeleteReq: async (reqId, photoId, requesterId, userReason, btn) => {
                    if (app.role !== 'manager') {
                        return app.ui.showAlert("Chỉ Manager mới có quyền duyệt lệnh xóa ảnh khỏi hệ thống!");
                    }
                    btn.innerText = "Đang xử lý...";
                    btn.disabled = true;
                    btn.classList.add('btn-loading');

                    try {
                        // 1. Lấy thông tin biển số trước khi xóa để gửi thông báo
                        const { data: photo } = await window.sb.from('photos').select('license_plate').eq('id', photoId).single();
                        const plate = photo ? photo.license_plate : 'đã chọn';

                        // 2. Xóa hẳn ảnh khỏi cơ sở dữ liệu (Vì đây là yêu cầu xóa từ chính chủ)
                        const { error: delError } = await window.sb.from('photos').delete().eq('id', photoId);
                        if (delError) throw delError;

                        await app.vehicle.cleanupVehicle(plate);

                        // 3. Đánh dấu Yêu cầu này là đã được duyệt
                        await window.sb.from('edit_requests').update({ status: 'approved' }).eq('id', reqId);

                        // 4. Gửi thông báo đến user
                        await app.notifications.add(requesterId, `Yêu cầu xóa ảnh xe ${plate} của bạn đã được Admin duyệt và thực thi.`);

                        // 5. Thông báo cho Admin & Load lại tab
                        app.ui.showAlert("Đã duyệt yêu cầu và xóa ảnh thành công!");
                        app.admin.logAction('approve_delete_req', photoId, { plate: plate });
                        app.admin.loadTab('delete');

                    } catch (err) {
                        app.ui.showAlert("Lỗi khi duyệt xóa: " + err.message);
                        btn.innerText = "DUYỆT XÓA";
                        btn.disabled = false;
                        btn.classList.remove('btn-loading');
                    }
                },
                denyReq: async (reqId, btn) => {
                    app.ui.showPrompt("Nhập lý do từ chối yêu cầu này (Tùy chọn):", "", async (reason) => {
                        btn.innerText = "Đang xử lý..."; btn.disabled = true; btn.classList.add('btn-loading');
                        try {
                            const { data: req } = await window.sb.from('edit_requests').select('requester_id, license_plate, new_data').eq('id', reqId).single();
                            await window.sb.from('edit_requests').update({ status: 'denied' }).eq('id', reqId);

                            let actionName = req.new_data.request_type === 'delete_photo' ? 'xóa ảnh' : 'chỉnh sửa';
                            let reasonMsg = reason ? ` Lý do: ${reason}` : '';
                            await app.notifications.add(req.requester_id, `Yêu cầu ${actionName} cho xe ${req.license_plate} của bạn đã bị từ chối.${reasonMsg}`);

                            // Load lại tab đúng với loại request
                            if (req.new_data.request_type === 'delete_photo') app.admin.loadTab('delete');
                            else app.admin.loadTab('requests');
                        } catch (err) {
                            app.ui.showAlert("Lỗi: " + err.message);
                            btn.innerText = "TỪ CHỐI"; btn.disabled = false; btn.classList.remove('btn-loading');
                        }
                    });
                }
            },

            upload: {
                existingVehiclesList:[],
                checkModelWarning: () => {
                    const warningEl = document.getElementById('model-warning-msg');
                    const plateInput = document.getElementById('up-plate');
                    const modelInput = document.getElementById('up-model');
                    
                    if (!warningEl || !plateInput || !modelInput) return;

                    const rawPlate = plateInput.value.replace(/[^A-Z0-9-]/gi, '').toUpperCase();
                    const currentModel = modelInput.value.trim().toLowerCase();

                    // Nếu chưa nhập đủ thông tin thì ẩn cảnh báo
                    if (!rawPlate || !currentModel) {
                        warningEl.classList.add('hidden');
                        return;
                    }

                    // Nếu không phải là biển có hậu tố (-1, -2...) thì bỏ qua
                    const parts = rawPlate.split('-');
                    if (parts.length < 2) {
                        warningEl.classList.add('hidden');
                        return;
                    }

                    const basePlate = parts[0];
                    const existingVehicles = app.upload.existingVehiclesList ||[];

                    // Nếu chiếc xe định danh này (-1, -2) đã thực sự tồn tại trong DB, bỏ qua cảnh báo
                    const exactVehicle = existingVehicles.find(v => v.license_plate === rawPlate);
                    if (exactVehicle) {
                        warningEl.classList.add('hidden');
                        return;
                    }

                    // Đối chiếu với Model của chiếc xe nguyên bản (không có hậu tố)
                    // Dùng includes để bao quát cả trường hợp user gõ tắt (VD: Gốc là Thaco BC095, gõ BC095 vẫn báo)
                    const baseVehicle = existingVehicles.find(v => v.license_plate === basePlate);
                    if (baseVehicle && baseVehicle.model) {
                        const baseModelLower = baseVehicle.model.toLowerCase();
                        if (baseModelLower === currentModel || baseModelLower.includes(currentModel) || currentModel.includes(baseModelLower)) {
                            warningEl.classList.remove('hidden'); // Trùng hoặc gần trùng Model -> Hiện cảnh báo đỏ
                            return;
                        }
                    }
                    
                    warningEl.classList.add('hidden');
                },

                initMap: () => {
                    app.uploadMap = L.map('upload-map').setView([10.762622, 106.660172], 13);
                    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                        attribution: '&copy; OpenStreetMap contributors'
                    }).addTo(app.uploadMap);

                    app.uploadMap.on('click', async (e) => {
                        const { lat, lng } = e.latlng;
                        if (app.uploadMarker) app.uploadMap.removeLayer(app.uploadMarker);
                        app.uploadMarker = L.marker([lat, lng]).addTo(app.uploadMap);

                        const address = await app.utils.reverseGeocode(lat, lng);
                        document.getElementById('up-location').value = address;
                    });
                },

                addBlurPanel: () => {
                    const currentCount = document.querySelectorAll('.blur-panel').length;

                    if (currentCount >= 3) {
                        return app.ui.showAlert("Bạn chỉ được thêm tối đa 3 vùng làm mờ cho mỗi ảnh.");
                    }

                    // Nhận diện iOS / MacOS
                    const isApple = /Mac|iPod|iPhone|iPad/.test(navigator.platform) || (/Macintosh/.test(navigator.userAgent) && 'ontouchend' in document);
                    const isSupported = localStorage.getItem('vnbus_blur_supported') === 'true';

                    // Nếu là Apple và chưa xác nhận hoạt động tốt -> Hiện cảnh báo
                    if (isApple && !isSupported) {
                        app.ui.showAlert(
                            "TỪ TỪ ĐÃ! Có vẻ thiết bị của bạn là iOS/MacOS, tính năng này có thể không hoạt động. Nếu bạn vẫn tiếp tục mà ảnh đầu ra bị lỗi thì sẽ ngay lập tức bị từ chối.",
                            () => { app.upload.testBlurCapability(); },
                            () => { /* Ấn hủy thì không làm gì cả */ },
                            { btnOkText: "Tiếp tục", btnCancelText: "Hủy", title: "Cảnh báo tương thích" }
                        );
                        return;
                    }

                    // Nếu không phải Apple, hoặc đã lưu cache hỗ trợ -> Bypass luôn
                    app.upload.performAddBlurPanel();
                },

                testBlurCapability: () => {
                    // Hiện trạng thái Loading...
                    app.ui.showAlert("<i class='fa-solid fa-circle-notch fa-spin text-2xl mb-2 text-black'></i><br>Đang render ảnh test...", null, null, { hideButtons: true, title: "Đang kiểm tra..." });

                    const img = new Image();
                    img.crossOrigin = "Anonymous"; // Bắt buộc để canvas xuất base64 từ domain postimg.cc
                    img.onload = () => {
                        try {
                            const canvas = document.createElement('canvas');
                            const ctx = canvas.getContext('2d');

                            // Scale nhỏ lại để render test cho nhanh
                            const scale = 0.4;
                            canvas.width = img.width * scale;
                            canvas.height = img.height * scale;

                            // Vẽ ảnh gốc
                            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                            // Áp dụng blur bao trùm toàn bộ (mô phỏng đúng logic thực tế)
                            ctx.save();
                            ctx.filter = 'blur(20px)';
                            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                            ctx.restore();

                            const resultDataUrl = canvas.toDataURL('image/jpeg', 0.8);

                            // Hiển thị kết quả ra alert
                            app.ui.showAlert(
                                "Đã áp dụng blur. Bạn có nhìn rõ chiếc xe buýt không?",
                                () => {
                                    // User bấm "CÓ" (Nhìn rõ -> Tức là Blur không hoạt động)
                                    app.ui.showAlert(
                                        "Thiết bị của bạn không hỗ trợ blur, có thể test lại nếu bạn muốn!",
                                        () => { app.upload.testBlurCapability(); },
                                        () => { /* Đóng */ },
                                        { btnOkText: "Test lại", btnCancelText: "Ok", title: "Thất bại" }
                                    );
                                },
                                () => {
                                    // User bấm "KHÔNG" (Không nhìn rõ -> Tức là Blur làm mờ tốt)
                                    localStorage.setItem('vnbus_blur_supported', 'true');
                                    app.upload.performAddBlurPanel();
                                },
                                {
                                    imgSrc: resultDataUrl,
                                    btnOkText: "Có",
                                    btnCancelText: "Không",
                                    title: "Kiểm tra hiển thị"
                                }
                            );
                        } catch (e) {
                            app.ui.showAlert("Lỗi bảo mật ảnh. Vui lòng bỏ qua tính năng này.", () => { }, null, { btnOkText: "Đóng" });
                        }
                    };
                    img.onerror = () => {
                        app.ui.showAlert("Lỗi mạng tải ảnh test. Vui lòng thử lại sau.", () => { }, null, { btnOkText: "Đóng" });
                    };
                    img.src = "https://i.postimg.cc/yxT5sw0C/IMG-20260313-150906.jpg";
                },

                performAddBlurPanel: () => {
                    // (Đây là logic chèn ô làm mờ cũ của bạn được tách ra)
                    const container = document.getElementById('preview-container');
                    const id = 'blur-' + Date.now();
                    const panel = document.createElement('div');
                    panel.className = 'blur-panel';
                    panel.id = id;

                    panel.style.left = '40%';
                    panel.style.top = '40%';

                    panel.innerHTML = `<button type="button" class="delete-blur" onclick="app.upload.removeBlurPanel('${id}')" title="Xóa vùng này"><i class="fa-solid fa-xmark"></i></button>`;

                    let isDragging = false;
                    let startX, startY, initialLeft, initialTop;

                    const startDrag = (e) => {
                        if (e.target.closest('.delete-blur')) return;
                        const rect = panel.getBoundingClientRect();
                        const clientX = e.clientX || e.touches[0].clientX;
                        const clientY = e.clientY || e.touches[0].clientY;

                        if (clientX > rect.right - 15 && clientY > rect.bottom - 15) return;

                        e.stopPropagation();
                        isDragging = true;
                        startX = clientX;
                        startY = clientY;
                        initialLeft = panel.offsetLeft;
                        initialTop = panel.offsetTop;
                    };

                    panel.addEventListener('mousedown', startDrag);
                    panel.addEventListener('touchstart', startDrag, { passive: false });

                    const onMove = (clientX, clientY) => {
                        if (!isDragging) return;
                        const dx = clientX - startX;
                        const dy = clientY - startY;

                        let newLeft = initialLeft + dx;
                        let newTop = initialTop + dy;

                        const maxLeft = container.offsetWidth - panel.offsetWidth;
                        const maxTop = container.offsetHeight - panel.offsetHeight;

                        panel.style.left = Math.max(0, Math.min(newLeft, maxLeft)) + 'px';
                        panel.style.top = Math.max(0, Math.min(newTop, maxTop)) + 'px';
                    };

                    const handleMouseMove = (e) => { if (isDragging) { e.preventDefault(); onMove(e.clientX, e.clientY); } };
                    const handleTouchMove = (e) => { if (isDragging) { e.preventDefault(); onMove(e.touches[0].clientX, e.touches[0].clientY); } };
                    const endDrag = () => { isDragging = false; };

                    document.addEventListener('mousemove', handleMouseMove);
                    document.addEventListener('touchmove', handleTouchMove, { passive: false });
                    document.addEventListener('mouseup', endDrag);
                    document.addEventListener('touchend', endDrag);

                    container.appendChild(panel);
                    app.upload.updateBlurBtn();
                },

                removeBlurPanel: (id) => {
                    const panel = document.getElementById(id);
                    if (panel) panel.remove();
                    app.upload.updateBlurBtn();
                },

                updateBlurBtn: () => {
                    const count = document.querySelectorAll('.blur-panel').length;
                    const btn = document.getElementById('btn-add-blur');
                    if (btn) btn.innerHTML = `<i class="fa-solid fa-droplet-slash mr-1"></i> Che vật thể (${count}/3)`;
                },

                checkPlate: async (val) => {
                    const rawPlate = val.replace(/[^A-Z0-9-]/gi, '').toUpperCase();
                    // Cho phép BKS gốc và tùy chọn hậu tố -1, -2, -3...
                    const regex = /^([0-9]{2}[A-Z]{1,2}[0-9]{4,5}|\d{2}LD\d{4,5}|T\d{6})(-[1-9][0-9]*)?$/;
                    const msg = document.getElementById('plate-msg');

                    if (!regex.test(rawPlate)) {
                        msg.innerText = "Định dạng BKS không hợp lệ (VD: 29A12345 hoặc 29A12345-1)";
                        msg.className = "text-xs mt-1 text-red-600 font-bold";
                        return;
                    }

                    msg.innerText = "Đang kiểm tra dữ liệu biển định danh...";
                    msg.className = "text-xs mt-1 text-gray-500";

                    // Tách biển gốc và hậu tố
                    const parts = rawPlate.split('-');
                    const basePlate = parts[0];
                    const currentSuffix = parts[1] ? parseInt(parts[1]) : 0; // 0 là biển gốc

                    try {
                        // Lấy tất cả các xe có chung biển gốc
                        const { data: existingVehicles } = await app.utils.promiseWithTimeout(
                            window.sb.from('vehicles').select('*').ilike('license_plate', `${basePlate}%`),
                            5000
                        );
                        app.upload.existingVehiclesList = existingVehicles || [];
                        app.upload.checkModelWarning && app.upload.checkModelWarning();

                        // Tìm các hậu tố đã tồn tại trong DB
                        let existingSuffixes = [];
                        if (existingVehicles) {
                            existingVehicles.forEach(v => {
                                if (v.license_plate === basePlate) existingSuffixes.push(0);
                                else {
                                    const p = v.license_plate.split('-');
                                    if (p.length === 2 && p[0] === basePlate && !isNaN(p[1])) {
                                        existingSuffixes.push(parseInt(p[1]));
                                    }
                                }
                            });
                        }

                        // Kiểm tra logic thứ tự (Không có gốc thì không được -1, không có -1 thì không được -2)
                        const maxExisting = existingSuffixes.length > 0 ? Math.max(...existingSuffixes) : -1;
                        if (!existingSuffixes.includes(currentSuffix)) {
                            const expectedNext = maxExisting + 1;
                            if (currentSuffix !== expectedNext) {
                                if (expectedNext === 0) {
                                    msg.innerText = `Biển gốc chưa tồn tại. Vui lòng nhập ${basePlate} trước.`;
                                } else {
                                    msg.innerText = `Sai thứ tự định danh! Vui lòng nhập đúng tuần tự: ${basePlate}-${expectedNext} trước.`;
                                }
                                msg.className = "text-xs mt-1 text-red-600 font-bold";
                                return;
                            }
                        }

                        // Tìm chính xác xe user đang nhập
                        const exactVehicle = existingVehicles?.find(v => v.license_plate === rawPlate);

                        if (exactVehicle) {
                            app.vehicleLocked = true;
                            app.currentVehicle = exactVehicle;
                            document.getElementById('up-operator').value = exactVehicle.operator;
                            document.getElementById('up-type').value = exactVehicle.type;
                            document.getElementById('up-model').value = exactVehicle.model;
                            document.getElementById('up-route').value = exactVehicle.route_no || '';

                            ['up-model'].forEach(id => {
                                document.getElementById(id).readOnly = true;
                                document.getElementById(id).classList.add('bg-gray-100');
                            });
                            document.getElementById('up-type').disabled = true;
                            document.getElementById('up-type').classList.add('bg-gray-100');['up-operator', 'up-route'].forEach(id => {
                                document.getElementById(id).readOnly = false;
                                document.getElementById(id).classList.remove('bg-gray-100');
                            });

                            document.getElementById('locked-msg').classList.remove('hidden');

                            // --- MỚI: Truy vấn người chụp, mặc định trống ---
                            const { data: shootersData } = await window.sb
                                .from('photos')
                                .select('profiles(username)')
                                .eq('license_plate', rawPlate)
                                .eq('status', 'approved');

                            let shootersText = "";
                            if (shootersData && shootersData.length > 0) {
                                const uniqueUsers = [...new Set(shootersData.map(p => p.profiles?.username).filter(Boolean))];

                                if (uniqueUsers.length === 1) {
                                    shootersText = `Xe này cũng đã được chụp bởi <b>${uniqueUsers[0]}</b>.`;
                                } else if (uniqueUsers.length === 2) {
                                    shootersText = `Xe này cũng đã được chụp bởi <b>${uniqueUsers[0]}</b> và <b>${uniqueUsers[1]}</b>.`;
                                } else if (uniqueUsers.length > 2) {
                                    shootersText = `Xe này cũng đã được chụp bởi <b>${uniqueUsers[0]}</b>, <b>${uniqueUsers[1]}</b> và <b>${uniqueUsers.length - 2} người khác</b>.`;
                                }
                            }

                            // Xử lý hiển thị gợi ý các đời xe khác (BKS có hậu tố -1, -2...)
                            let suggestionHtml = '';
                            const otherGens = existingVehicles.filter(v => v.license_plate !== rawPlate);
                            if (otherGens.length > 0) {
                                const links = otherGens.map(v => `<a href="javascript:void(0)" onclick="document.getElementById('up-plate').value='${v.license_plate}'; app.upload.checkPlate('${v.license_plate}')" class="text-blue-600 hover:underline font-bold">${v.license_plate}</a>`).join(' hoặc ');
                                suggestionHtml = `<span class="text-gray-500 font-normal">Không phải xe này? Thử: ${links}</span>`;
                            }

                            // Gộp nội dung. Nếu không có ai chụp & không có xe gợi ý thì sẽ không hiện gì
                            const finalText = [shootersText, suggestionHtml].filter(Boolean).join('<br>');
                            msg.innerHTML = finalText;
                            msg.className = "text-xs mt-1 text-black";

                        } else {
                            app.vehicleLocked = false;
                            app.currentVehicle = null;['up-operator', 'up-model', 'up-route'].forEach(id => {
                                document.getElementById(id).readOnly = false;
                                document.getElementById(id).classList.remove('bg-gray-100');
                            });
                            document.getElementById('up-type').disabled = false;
                            document.getElementById('up-type').classList.remove('bg-gray-100');

                            document.getElementById('locked-msg').classList.add('hidden');

                            // NẾU LÀ BIỂN SỐ HOÀN TOÀN MỚI -> KHÔNG HIỆN GÌ CẢ
                            msg.innerText = "";
                            msg.className = "hidden";
                        }
                    } catch (err) {
                        msg.innerText = "Mất kết nối server, vui lòng nhập lại BKS.";
                        msg.className = "text-xs mt-1 text-amber-600";
                    }
                },

                toggleRoute: (val) => {
                    const lbl = document.getElementById('lbl-route');
                    if (val === 'bus') lbl.innerText = "Tuyến";
                    else lbl.innerText = "Tuyến (Điểm đầu - Cuối)";
                },

                toggleColor: (isBlack) => {
                    app.wmState.color = isBlack ? 'black' : 'white';
                    const el = document.getElementById('draggable-watermark');
                    if (isBlack) el.classList.add('wm-black');
                    else el.classList.remove('wm-black');
                },

                removeImage: () => {
                    document.getElementById('up-file').value = '';
                    document.getElementById('preview-box').classList.add('hidden');
                    document.getElementById('preview-img').src = '';
                    app.rawFile = null;
                    app.currentExif = { camera: 'N/A', params: 'N/A' };
                    document.getElementById('up-camera').value = 'N/A';
                    document.getElementById('up-exif-params').value = 'N/A';
                    document.getElementById('up-date').value = '';

                    document.querySelectorAll('.blur-panel').forEach(p => p.remove());
                    if (app.upload.updateBlurBtn) app.upload.updateBlurBtn();
                },

                handleFileSelect: async (e) => {
                    const file = e.target.files[0];
                    if (file) {
                        if (file.size > 20 * 1024 * 1024) {
                            app.ui.showAlert("File quá lớn (>20MB). Vui lòng chọn ảnh nhỏ hơn.");
                            e.target.value = '';
                            return;
                        }

                        EXIF.getData(file, async function () {
                            const model = EXIF.getTag(this, "Model");
                            const fNumber = EXIF.getTag(this, "FNumber");
                            const exposureTime = EXIF.getTag(this, "ExposureTime");
                            const iso = EXIF.getTag(this, "ISOSpeedRatings");
                            const dateTimeOriginal = EXIF.getTag(this, "DateTimeOriginal");

                            const lat = EXIF.getTag(this, "GPSLatitude");
                            const latRef = EXIF.getTag(this, "GPSLatitudeRef");
                            const lon = EXIF.getTag(this, "GPSLongitude");
                            const lonRef = EXIF.getTag(this, "GPSLongitudeRef");

                            if (!model) {
                                app.ui.showAlert("Ảnh không chứa thông tin EXIF bắt buộc. Vui lòng chọn ảnh gốc.");
                                e.target.value = '';
                                return;
                            }

                            let shutter = exposureTime;
                            if (exposureTime < 1) shutter = `1/${Math.round(1 / exposureTime)}`;

                            app.currentExif = {
                                camera: model,
                                params: `f/${fNumber} | ${shutter}s | ISO ${iso}`
                            };
                            document.getElementById('up-camera').value = app.currentExif.camera;
                            document.getElementById('up-exif-params').value = app.currentExif.params;

                            if (!dateTimeOriginal) {
                                app.ui.showAlert("Ảnh không chứa thông tin ngày chụp (EXIF Date). Việc có ngày chụp gốc là bắt buộc. Vui lòng chọn file ảnh nguyên bản.");
                                e.target.value = '';
                                return;
                            } else {
                                const datePart = dateTimeOriginal.split(' ')[0].replace(/:/g, '-');
                                document.getElementById('up-date').value = datePart;
                            }

                            if (lat && lon && latRef && lonRef) {
                                const toDecimal = (gps, ref) => {
                                    let dec = gps[0] + gps[1] / 60 + gps[2] / 3600;
                                    if (ref === "S" || ref === "W") dec = dec * -1;
                                    return dec;
                                };

                                const latDec = toDecimal(lat, latRef);
                                const lonDec = toDecimal(lon, lonRef);

                                const address = await app.utils.reverseGeocode(latDec, lonDec);
                                if (address && address !== "Vị trí không xác định") {
                                    document.getElementById('up-location').value = address;
                                    app.utils.geocodeAddress(address);
                                }
                            }
                        });

                        const img = new Image();
                        const url = URL.createObjectURL(file);
                        img.onload = () => {
                            const w = img.width; const h = img.height;

                            if (h > w) {
                                app.ui.showAlert("Chỉ chấp nhận ảnh ngang (Landscape). Vui lòng chọn ảnh khác.");
                                e.target.value = ''; URL.revokeObjectURL(url); return;
                            }

                            // --- THÊM CHECK TỐI THIỂU 1080P Ở ĐÂY ---
                            if (h < 1080) {
                                app.ui.showAlert(`Độ phân giải ảnh quá thấp (${w}x${h}). Yêu cầu kích thước tối thiểu đạt chuẩn 1080p (Chiều cao ảnh phải ≥ 1080px).`);
                                e.target.value = ''; URL.revokeObjectURL(url); return;
                            }
                            // ----------------------------------------

                            const ratio = w / h;
                            const validRatios =[16 / 9, 3 / 2, 4 / 3];
                            const isValid = validRatios.some(r => Math.abs(ratio - r) < 0.05);

                            if (!isValid) {
                                app.ui.showAlert(`Tỉ lệ ảnh không đúng quy định (Tỉ lệ hiện tại: ${(w/h).toFixed(2)}). Phải là 16:9, 3:2 hoặc 4:3.`);
                                e.target.value = ''; URL.revokeObjectURL(url); return;
                            }

                            app.rawFile = file;
                            const previewImg = document.getElementById('preview-img');
                            previewImg.src = url;
                            document.getElementById('preview-box').classList.remove('hidden');

                            const name = app.user?.user_metadata?.username || "Guest";
                            const wmName = document.getElementById('wm-username');
                            wmName.innerText = name;

                            document.getElementById('preview-footer-copy').innerText = `Bản quyền bởi ${name}`;

                            const container = document.getElementById('preview-container');
                            const footerBar = document.getElementById('preview-footer-bar');
                            const wmDrag = document.getElementById('draggable-watermark');

                            footerBar.style.height = '8%';
                            wmDrag.classList.remove('hidden');
                            wmDrag.style.top = '50%';
                            wmDrag.style.left = '50%';
                            wmDrag.style.transform = 'translate(-50%, -50%)';
                            wmDrag.classList.remove('wm-active');

                            document.getElementById('chk-wm-black').checked = false;
                            app.upload.toggleColor(false);
                            app.wmState = { x: 0.5, y: 0.5, color: 'white' };
                        }
                        img.src = url;
                    }
                },

                initDraggable: () => {
                    if (app.draggableInitialized) return;
                    app.draggableInitialized = true;

                    const el = document.getElementById('draggable-watermark');
                    const container = document.getElementById('preview-container');
                    let isDragging = false;
                    let startX, startY, initialLeft, initialTop;

                    document.addEventListener('mousedown', (e) => {
                        if (!el.contains(e.target)) el.classList.remove('wm-active');
                    });
                    document.addEventListener('touchstart', (e) => {
                        if (!el.contains(e.target)) el.classList.remove('wm-active');
                    });

                    el.addEventListener('mousedown', (e) => {
                        e.stopPropagation();
                        el.classList.add('wm-active');
                        isDragging = true;
                        startX = e.clientX;
                        startY = e.clientY;
                        initialLeft = el.offsetLeft;
                        initialTop = el.offsetTop;
                        el.style.transform = 'none';
                    });

                    el.addEventListener('touchstart', (e) => {
                        e.stopPropagation();
                        el.classList.add('wm-active');
                        isDragging = true;
                        startX = e.touches[0].clientX;
                        startY = e.touches[0].clientY;
                        initialLeft = el.offsetLeft;
                        initialTop = el.offsetTop;
                        el.style.transform = 'none';
                    });

                    const onMove = (clientX, clientY) => {
                        if (!isDragging) return;

                        const dx = clientX - startX;
                        const dy = clientY - startY;

                        let newLeft = initialLeft + dx;
                        let newTop = initialTop + dy;

                        const maxLeft = container.offsetWidth - el.offsetWidth;
                        const maxTop = container.offsetHeight - el.offsetHeight - (container.offsetHeight * 0.08);

                        if (newLeft < 0) newLeft = 0;
                        if (newLeft > maxLeft) newLeft = maxLeft;
                        if (newTop < 0) newTop = 0;
                        if (newTop > maxTop) newTop = maxTop;

                        el.style.left = newLeft + 'px';
                        el.style.top = newTop + 'px';

                        const centerX = newLeft + (el.offsetWidth / 2);
                        const centerY = newTop + (el.offsetHeight / 2);

                        app.wmState.x = centerX / container.offsetWidth;
                        app.wmState.y = centerY / container.offsetHeight;
                    };

                    document.addEventListener('mousemove', (e) => {
                        if (isDragging) { e.preventDefault(); onMove(e.clientX, e.clientY); }
                    });

                    document.addEventListener('touchmove', (e) => {
                        if (isDragging) { e.preventDefault(); onMove(e.touches[0].clientX, e.touches[0].clientY); }
                    }, { passive: false });

                    const onEnd = () => { isDragging = false; };
                    document.addEventListener('mouseup', onEnd);
                    document.addEventListener('touchend', onEnd);
                },

                submit: async (e) => {
                    e.preventDefault();
                    if (!app.user) return app.auth.check();
                    if (!app.rawFile) return app.ui.showAlert("Vui lòng chọn ảnh!");

                    const valPlate = document.getElementById('up-plate').value.trim();
                    const valOp = document.getElementById('up-operator').value.trim();
                    const valRoute = document.getElementById('up-route').value.trim();
                    const valModel = document.getElementById('up-model').value.trim();
                    const valLoc = document.getElementById('up-location').value.trim();
                    const valDate = document.getElementById('up-date').value;

                    if (!valPlate || !valOp || !valRoute || !valModel || !valLoc || !valDate) {
                        app.ui.showAlert("Vui lòng nhập đầy đủ thông tin (trừ ghi chú)!");
                        return;
                    }

                    // Trỏ đích danh vào cái recaptcha nằm trong form upload
                    const uploadRecaptchaNode = document.querySelector('#upload-form .g-recaptcha-response');
                    const captchaResponse = uploadRecaptchaNode ? uploadRecaptchaNode.value : '';

                    if (!captchaResponse) {
                        return app.ui.showAlert("Vui lòng xác nhận 'Tôi không phải là người máy' (Recaptcha).");
                    }

                    const btn = document.getElementById('btn-submit');
                    const originalText = btn.innerHTML;

                    // Khóa nút bấm và bật Modal Progress
                    btn.disabled = true;
                    app.ui.showUploadProgress();

                    try {
                        const username = app.user?.user_metadata?.username || "Guest";
                        const finalBlob = await app.utils.watermark(app.rawFile, username, app.wmState);

                        // Sử dụng Promise bọc File Reader để xử lý đồng bộ mượt mà hơn
                        const base64data = await new Promise((resolve) => {
                            const reader = new FileReader();
                            reader.readAsDataURL(finalBlob);
                            reader.onloadend = () => resolve(reader.result);
                        });

                        const metadata = {
                            plate: valPlate.replace(/[^A-Z0-9-]/gi, '').toUpperCase(),
                            operator: valOp,
                            type: document.getElementById('up-type').value,
                            route: valRoute,
                            model: valModel,
                            location: valLoc,
                            note: document.getElementById('up-note').value,
                            taken_at: valDate,
                            username: username,
                            camera_model: app.currentExif.camera,
                            exif_params: app.currentExif.params
                        };

                        const response = await fetch('/api/upload', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                imageBase64: base64data,
                                metadata: metadata,
                                userId: app.user.id,
                                captchaToken: captchaResponse
                            })
                        });

                        const result = await response.json();

                        if (!result.success) {
                            // Xử lý nếu result.error trả về là một Object (ví dụ lỗi từ backend/supabase)
                            let errorDetail = result.error;
                            if (typeof errorDetail === 'object' && errorDetail !== null) {
                                // Lấy trường message nếu có, không thì chuyển đổi thành chuỗi JSON để đọc được lỗi
                                errorDetail = errorDetail.message || JSON.stringify(errorDetail);
                            }
                            throw new Error(errorDetail || 'Máy chủ từ chối yêu cầu Upload.');
                        }

                        // Gọi hàm giao diện Thành Công
                        app.ui.updateUploadSuccess();

                    } catch (err) {
                        // Xử lý fallback trong trường hợp err.message vẫn bị ép thành[object Object]
                        let displayError = err.message;
                        if (displayError === '[object Object]') {
                            displayError = JSON.stringify(err);
                        }

                        // Gọi hàm giao diện Báo Lỗi
                        app.ui.updateUploadError(displayError);
                    } finally {
                        btn.innerHTML = originalText;
                        btn.disabled = false;
                    }
                }
            },

            vehicle: {
                currentHistoryData: [],
                tempHistory:[],
                currentHistoryPrefix: '',

                cleanupVehicle: async (plate) => {
                    if (!plate) return;
                    try {
                        const { data, error } = await window.sb.from('photos').select('id').eq('license_plate', plate).in('status', ['approved', 'pending']).limit(1);
                        if (!error && (!data || data.length === 0)) {
                            await window.sb.from('vehicles').delete().eq('license_plate', plate);
                            await window.sb.from('vehicle_history').delete().eq('license_plate', plate);
                        }
                    } catch (err) {}
                },

                toggleEditHistory: (prefix = '') => {
                    if(!app.user) return app.auth.check();
                    app.vehicle.currentHistoryPrefix = prefix;
                    const ui = document.getElementById(prefix + 'history-edit-ui');

                    if(ui.classList.contains('hidden')) {
                        ui.classList.remove('hidden');
                        // Copy dữ liệu ra temp để sửa
                        app.vehicle.tempHistory = JSON.parse(JSON.stringify(app.vehicle.currentHistoryData));
                        app.vehicle.renderEditList(prefix);
                    } else {
                        ui.classList.add('hidden');
                        app.vehicle.tempHistory =[];
                        document.getElementById(prefix + 'sortable-history').innerHTML = '';
                    }
                },

                // Hàm sắp xếp tự động dựa trên effective_date
                sortTempHistory: () => {
                    app.vehicle.tempHistory.sort((a, b) => {
                        const dateA = a.effective_date ? new Date(a.effective_date).getTime() : 0;
                        const dateB = b.effective_date ? new Date(b.effective_date).getTime() : 0;
                        return dateA - dateB; // Cũ nhất nằm trên, mới nhất rớt xuống dưới
                    });
                },

                renderEditList: (prefix = app.vehicle.currentHistoryPrefix) => {
                    app.vehicle.sortTempHistory();
                    const container = document.getElementById(prefix + 'sortable-history');
                    container.innerHTML = '';

                    app.vehicle.tempHistory.forEach((h, index) => {
                        const div = document.createElement('div');
                        div.className = "flex gap-2 items-center bg-white p-2 border border-gray-200 rounded text-xs hover:border-amber-400 transition";
                        div.innerHTML = `
                            <input type="date" value="${app.utils.escapeAttr(h.effective_date || '')}" onchange="app.vehicle.updateHistoryItem(${index}, 'effective_date', this.value, '${prefix}')" class="border border-gray-300 p-1.5 rounded text-gray-700 w-[18%] outline-none focus:ring-1 focus:ring-amber-500">
                            <input type="text" value="${app.utils.escapeAttr(h.operator)}" placeholder="Đơn vị" onchange="app.vehicle.updateHistoryItem(${index}, 'operator', this.value, '${prefix}')" class="border border-gray-300 p-1.5 rounded w-[25%] outline-none focus:ring-1 focus:ring-amber-500">
                            <input type="text" value="${app.utils.escapeAttr(h.route || '')}" placeholder="Tuyến" onchange="app.vehicle.updateHistoryItem(${index}, 'route', this.value, '${prefix}')" class="border border-gray-300 p-1.5 rounded w-[15%] outline-none focus:ring-1 focus:ring-amber-500">
                            <input type="text" value="${app.utils.escapeAttr(h.note || '')}" placeholder="Ghi chú (BKS cũ...)" onchange="app.vehicle.updateHistoryItem(${index}, 'note', this.value, '${prefix}')" class="border border-gray-300 p-1.5 rounded flex-1 outline-none focus:ring-1 focus:ring-amber-500">
                            <button type="button" onclick="app.vehicle.removeHistoryItem(${index}, '${prefix}')" class="text-red-500 hover:text-white hover:bg-red-500 rounded px-2 py-1 font-bold transition ml-1 shrink-0"><i class="fa-solid fa-trash"></i></button>
                        `;
                        container.appendChild(div);
                    });
                },

                updateHistoryItem: (index, field, value, prefix) => {
                    app.vehicle.tempHistory[index][field] = value;
                    // Nếu sửa Ngày, tự động render lại để nhảy lên xuống đúng thứ tự
                    if (field === 'effective_date') {
                        app.vehicle.renderEditList(prefix);
                    }
                },

                addHistoryItem: (prefix = '') => {
                    const dateVal = document.getElementById(prefix + 'hist-new-date').value;
                    const op = document.getElementById(prefix + 'hist-new-op').value;
                    const route = document.getElementById(prefix + 'hist-new-route').value;
                    const note = document.getElementById(prefix + 'hist-new-note') ? document.getElementById(prefix + 'hist-new-note').value : '';

                    if(!dateVal || !op) return app.ui.showAlert("Vui lòng nhập Ngày áp dụng và Đơn vị vận hành!");

                    app.vehicle.tempHistory.push({
                        license_plate: app.currentPlate,
                        effective_date: dateVal,
                        operator: op,
                        route: route,
                        note: note
                    });

                    document.getElementById(prefix + 'hist-new-date').value = '';
                    document.getElementById(prefix + 'hist-new-op').value = '';
                    document.getElementById(prefix + 'hist-new-route').value = '';
                    if(document.getElementById(prefix + 'hist-new-note')) document.getElementById(prefix + 'hist-new-note').value = '';
                    
                    app.vehicle.renderEditList(prefix);
                },

                removeHistoryItem: (index, prefix) => {
                    app.vehicle.tempHistory.splice(index, 1);
                    app.vehicle.renderEditList(prefix);
                },

                saveHistory: async () => {
                    if (app.vehicle.tempHistory.length === 0 && !confirm("Danh sách lịch sử đang trống. Bạn có muốn xóa hết lịch sử không?")) return;

                    // Chuẩn hóa dữ liệu trước khi gửi
                    app.vehicle.sortTempHistory();
                    const payload = app.vehicle.tempHistory.map((h, i) => ({
                        license_plate: app.currentPlate,
                        operator: h.operator,
                        route: h.route,
                        note: h.note,
                        effective_date: h.effective_date || null,
                        display_order: i
                    }));

                    if(app.role === 'admin' || app.role === 'manager') {
                        try {
                            await window.sb.from('vehicle_history').delete().eq('license_plate', app.currentPlate);
                            if (payload.length > 0) await window.sb.from('vehicle_history').insert(payload);

                            app.ui.showAlert("Đã lưu lịch sử hoạt động thành công!", () => {
                                if (window.location.pathname.startsWith('/vehicle/')) {
                                    app.views.loadVehiclePage(app.currentPlate);
                                } else {
                                    app.views.loadHistory(app.currentPlate);
                                }
                            });
                        } catch (err) {
                            app.ui.showAlert("Lỗi khi lưu: " + err.message);
                        }
                    } else {
                        try {
                            const reqData = {
                                requester_id: app.user.id,
                                license_plate: app.currentPlate,
                                new_data: { request_type: 'update_history', history_items: payload },
                                status: 'pending'
                            };
                            const { error } = await window.sb.from('edit_requests').insert(reqData);
                            if (error) throw error;

                            app.ui.showAlert("Yêu cầu cập nhật lịch sử đã được gửi và chờ Admin duyệt.");
                            app.vehicle.toggleEditHistory(app.vehicle.currentHistoryPrefix);
                        } catch (err) {
                            app.ui.showAlert("Lỗi gửi yêu cầu: " + err.message);
                        }
                    }
                },

                toggleVehiclePageEdit: (plate) => {
                    if (!app.user) return app.auth.check();
                    const fields =['vehicle-edit-operator', 'vehicle-edit-model', 'vehicle-edit-note'];
                    const btnEdit = document.getElementById('btn-vehicle-edit');
                    const actionsDiv = document.getElementById('vehicle-edit-actions');

                    fields.forEach(id => {
                        const input = document.getElementById(id);
                        input.readOnly = !input.readOnly;
                        if (!input.readOnly) {
                             input.classList.add('bg-white', 'focus:ring-2', 'focus:ring-black');
                             input.classList.remove('bg-gray-50', 'cursor-not-allowed');
                        } else {
                             input.classList.remove('bg-white', 'focus:ring-2', 'focus:ring-black');
                             input.classList.add('bg-gray-50', 'cursor-not-allowed');
                        }
                    });

                    if (actionsDiv.classList.contains('hidden')) {
                        actionsDiv.classList.remove('hidden');
                        btnEdit.innerHTML = '<i class="fa-solid fa-times mr-1"></i> Hủy';
                        if (app.role === 'admin' || app.role === 'manager') document.getElementById('btn-vehicle-save').innerText = "Lưu ngay lập tức";
                    } else {
                        actionsDiv.classList.add('hidden');
                        btnEdit.innerHTML = '<i class="fa-solid fa-pen-to-square mr-1"></i> Sửa thông tin xe';
                    }
                },

                saveVehiclePageChanges: async (plate) => {
                    const btnSave = document.getElementById('btn-vehicle-save');
                    btnSave.disabled = true;
                    btnSave.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang lưu...';

                    const newData = {
                        operator: document.getElementById('vehicle-edit-operator').value.trim(),
                        model: document.getElementById('vehicle-edit-model').value.trim(),
                        note: document.getElementById('vehicle-edit-note').value.trim()
                    };

                    try {
                        if (app.role === 'admin' || app.role === 'manager') {
                            const { error } = await window.sb.from('vehicles').update(newData).eq('license_plate', plate);
                            if (error) throw error;
                            app.ui.showAlert("Đã cập nhật thông tin xe thành công!", () => { app.views.loadVehiclePage(plate); });
                        } else {
                            const { error } = await window.sb.from('edit_requests').insert({
                                requester_id: app.user.id, license_plate: plate, new_data: { ...newData, request_type: 'update_vehicle_details' }, status: 'pending'
                            });
                            if (error) throw error;
                            app.ui.showAlert("Đã gửi yêu cầu chỉnh sửa và đang chờ Admin duyệt.");
                            app.vehicle.toggleVehiclePageEdit(plate); 
                        }
                    } catch (err) { app.ui.showAlert("Lỗi: " + err.message); } finally { btnSave.disabled = false; btnSave.innerHTML = 'Gửi yêu cầu'; }
                }
            },

            utils: {
                // --- THÊM HÀM NÀY ĐỂ LÀM SẠCH DỮ LIỆU ---
                cleanText: (str) => {
                    if (!str) return '';
                    return DOMPurify.sanitize(str, { ALLOWED_TAGS: [] });
                },
                // --- THÊM HÀM NÀY ĐỂ BẢO VỆ CÁC THẺ INPUT ---
                escapeAttr: (str) => {
                    if (!str) return '';
                    return String(str)
                        .replace(/&/g, '&amp;')
                        .replace(/"/g, '&quot;')
                        .replace(/'/g, '&#39;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;');
                },
                // ----------------------------------------

                // --- THÊM HÀM NÀY VÀO ĐẦU UTILS ---
                getProxiedUrl: (url) => {
                    if (!url) return '';
                    // Đi qua Proxy của wsrv.nl, đồng thời ép nén thành WebP để load cực nhanh
                    if (url.includes('catbox.moe') || url.includes('postimg.cc') || url.includes('supabase.co')) {
                        return `https://wsrv.nl/?url=${encodeURIComponent(url)}&we`;
                    }
                    return url;
                },
                // -----------------------------------
                promiseWithTimeout: (promise, ms = 3000) => {
                    return new Promise((resolve, reject) => {
                        const timeoutId = setTimeout(() => {
                            reject(new Error("TIMEOUT"));
                        }, ms);
                        promise.then((res) => {
                            clearTimeout(timeoutId);
                            resolve(res);
                        }).catch((err) => {
                            clearTimeout(timeoutId);
                            reject(err);
                        });
                    });
                },

                watermark: (file, username, pos = { x: 0.5, y: 0.5, color: 'white' }) => {
                    return new Promise((resolve, reject) => {
                        const img = new Image();
                        const url = URL.createObjectURL(file);
                        img.onload = () => {
                            try {
                                const canvas = document.createElement('canvas');
                                const ctx = canvas.getContext('2d');

                                let width = img.width;
                                let height = img.height;
                                const maxDim = 2500;
                                if (width > maxDim || height > maxDim) {
                                    if (width > height) { height = Math.round(height * (maxDim / width)); width = maxDim; }
                                    else { width = Math.round(width * (maxDim / height)); height = maxDim; }
                                }

                                canvas.width = width;
                                canvas.height = height;
                                ctx.drawImage(img, 0, 0, width, height);

                                /* --- XỬ LÝ BLUR BOX VÀO CANVAS --- */
                                const imgEl = document.getElementById('preview-img');
                                const blurPanels = document.querySelectorAll('.blur-panel');

                                if (imgEl && blurPanels.length > 0) {
                                    const imgRect = imgEl.getBoundingClientRect();

                                    blurPanels.forEach(panel => {
                                        const panelRect = panel.getBoundingClientRect();

                                        const relX = (panelRect.left - imgRect.left) / imgRect.width;
                                        const relY = (panelRect.top - imgRect.top) / imgRect.height;
                                        const relW = panelRect.width / imgRect.width;
                                        const relH = panelRect.height / imgRect.height;

                                        const blurX = width * relX;
                                        const blurY = height * relY;
                                        const blurW = width * relW;
                                        const blurH = height * relH;

                                        ctx.save();
                                        ctx.beginPath();
                                        ctx.rect(blurX, blurY, blurW, blurH);
                                        ctx.clip();

                                        const blurAmount = Math.max(15, Math.min(50, width * 0.015));
                                        ctx.filter = `blur(${blurAmount}px)`;

                                        ctx.drawImage(img, 0, 0, width, height);
                                        ctx.restore();
                                    });
                                }
                                /* --------------------------------- */

                                const barHeight = height * 0.08;
                                const barY = height - barHeight;
                                const fontSize = barHeight * 0.4;
                                const fontFace = '"Montserrat", sans-serif';

                                ctx.save();
                                ctx.beginPath();
                                ctx.rect(0, barY, width, barHeight);
                                ctx.clip();

                                const blurAmount = Math.max(5, width * 0.005);
                                ctx.filter = `blur(${blurAmount}px)`;

                                ctx.drawImage(img, -width * 0.01, -height * 0.01, width * 1.02, height * 1.02);
                                ctx.restore();

                                ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
                                ctx.fillRect(0, barY, width, barHeight);

                                ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
                                ctx.fillRect(0, barY, width, 1.5);

                                ctx.fillStyle = "white";
                                ctx.font = `italic 900 ${fontSize}px ${fontFace}`;
                                ctx.textBaseline = 'middle';
                                ctx.textAlign = 'left';
                                ctx.fillText("VNBUSARCHIVE", barHeight / 2, height - barHeight / 2);

                                ctx.font = `700 ${fontSize}px ${fontFace}`;
                                const rightText = `Bản quyền bởi ${username}`;
                                const rightWidth = ctx.measureText(rightText).width;
                                ctx.fillText(rightText, width - rightWidth - (barHeight / 2), height - barHeight / 2);

                                ctx.save();
                                ctx.globalAlpha = 0.5;
                                ctx.fillStyle = pos.color === 'black' ? "black" : "white";
                                ctx.font = `700 ${fontSize * 3}px ${fontFace}`;
                                ctx.textAlign = 'center';
                                ctx.textBaseline = 'middle';

                                ctx.translate(width * pos.x, height * pos.y);
                                ctx.fillText(`© ${username}`, 0, 0);
                                ctx.restore();

                                canvas.toBlob((blob) => {
                                    if (blob) resolve(blob);
                                    else reject(new Error("Canvas failed to blob"));
                                }, 'image/jpeg', 0.90);
                            } catch (e) {
                                reject(e);
                            } finally {
                                URL.revokeObjectURL(url);
                            }
                        };
                        img.onerror = (e) => {
                            URL.revokeObjectURL(url);
                            reject(new Error("Không thể tải ảnh."));
                        };
                        img.src = url;
                    });
                },

                handleLike: async () => {
                    if (!app.user) return app.auth.check();
                    if (!app.currentPhoto) return;
                    if (app.currentPhoto.status === 'denied') return;

                    const photoId = app.currentPhoto.id;
                    const likeBtn = document.getElementById('btn-like');
                    const likeCountEl = document.getElementById('stat-likes');
                    let currentCount = parseInt(likeCountEl.innerText) || 0;

                    const isLiked = likeBtn.classList.contains('bg-gray-400');

                    if (isLiked) {
                        const { error } = await window.sb.from('photo_likes').delete().eq('photo_id', photoId).eq('user_id', app.user.id);

                        if (!error) {
                            likeBtn.classList.replace('bg-gray-400', 'bg-black');
                            likeBtn.innerHTML = '<i class="fa-regular fa-thumbs-up"></i> Thích ảnh này';
                            likeCountEl.innerText = Math.max(0, currentCount - 1);
                        } else {
                            app.ui.showAlert("Lỗi khi bỏ thích: " + error.message);
                        }
                    } else {
                        const { error } = await window.sb.from('photo_likes').insert({ photo_id: photoId, user_id: app.user.id });

                        if (!error) {
                            likeBtn.classList.replace('bg-black', 'bg-gray-400');
                            likeBtn.innerHTML = '<i class="fa-solid fa-check"></i> Đã thích';
                            likeCountEl.innerText = currentCount + 1;
                        } else {
                            if (error.code === '23505') {
                                likeBtn.classList.replace('bg-black', 'bg-gray-400');
                                likeBtn.innerHTML = '<i class="fa-solid fa-check"></i> Đã thích';
                            } else {
                                app.ui.showAlert("Lỗi khi thích: " + error.message);
                            }
                        }
                    }
                },

                reverseGeocode: async (lat, lng) => {
                    try {
                        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`);
                        const data = await res.json();
                        const addr = data.address;
                        const city = addr.city || addr.town || addr.village || addr.state || '';
                        const road = addr.road || '';
                        const suburb = addr.suburb || addr.quarter || '';

                        let result = [road, suburb, city].filter(Boolean).join(', ');
                        return result.replace(', Việt Nam', '');
                    } catch (e) { return "Vị trí không xác định"; }
                },

                geocodeAddress: async (locationText) => {
                    if (!locationText || locationText.length < 3) return;
                    try {
                        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationText + ', Việt Nam')}&limit=1`);
                        const data = await res.json();
                        if (data && data.length > 0) {
                            const { lat, lon } = data[0];
                            const coords = [parseFloat(lat), parseFloat(lon)];
                            app.uploadMap.setView(coords, 15);
                            if (app.uploadMarker) app.uploadMap.removeLayer(app.uploadMarker);
                            app.uploadMarker = L.marker(coords).addTo(app.uploadMap);
                        }
                    } catch (e) { }
                },

                showDetailMap: async (locationText) => {
                    const mapEl = document.getElementById('detail-map');
                    mapEl.style.display = 'block';

                    if (!app.detailMap) {
                        app.detailMap = L.map('detail-map').setView([10.762622, 106.660172], 13);
                        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                            attribution: '&copy; OSM'
                        }).addTo(app.detailMap);
                    }

                    try {
                        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationText + ', Việt Nam')}&limit=1`);
                        const data = await res.json();
                        if (data && data.length > 0) {
                            const { lat, lon } = data[0];
                            const coords = [parseFloat(lat), parseFloat(lon)];
                            app.detailMap.setView(coords, 15);
                            if (app.detailMarker) app.detailMap.removeLayer(app.detailMarker);
                            app.detailMarker = L.marker(coords).addTo(app.detailMap);
                            setTimeout(() => app.detailMap.invalidateSize(), 200);
                        } else {
                            mapEl.style.display = 'none';
                        }
                    } catch (e) { mapEl.style.display = 'none'; }
                },

                triggerRouteSuggestion: (inputId, suggestionId, query) => {
                    const box = document.getElementById(suggestionId);
                    if (!box) return;
                    const staticList = ['Dừng hoạt động', 'Tạm thời dừng hoạt động', 'Chưa hoạt động'];
                    // Nếu rỗng thì hiện tất cả, nếu nhập chữ thì lọc ra
                    const filtered = query.length === 0 ? staticList : staticList.filter(v => v.toLowerCase().includes(query.toLowerCase()));

                    if (filtered.length > 0) {
                        box.innerHTML = filtered.map(v => `<div class="suggestion-item" onmousedown="event.preventDefault(); document.getElementById('${inputId}').value = '${v}'; document.getElementById('${suggestionId}').classList.remove('active');">${v}</div>`).join('');
                        box.classList.add('active');
                    } else { box.classList.remove('active'); }
                },

                triggerSuggestion: async (inputId, suggestionId, query, field = 'model') => {
                    const box = document.getElementById(suggestionId);
                    if (app.suggestionTimeouts[inputId]) clearTimeout(app.suggestionTimeouts[inputId]);

                    if (query.length < 1) { box.classList.remove('active'); return; }

                    if (app.suggestionControllers && app.suggestionControllers[inputId]) {
                        app.suggestionControllers[inputId].abort();
                    }

                    const controller = new AbortController();
                    if (!app.suggestionControllers) app.suggestionControllers = {};
                    app.suggestionControllers[inputId] = controller;

                    try {
                        const { data, error } = await window.sb
                            .from('vehicles')
                            .select(field)
                            .ilike(field, `%${query}%`)
                            .limit(15)
                            .abortSignal(controller.signal);

                        if (error) { if (error.code === 20 || error.name === 'AbortError') return; throw error; }

                        if (data && data.length > 0) {
                            const uniqueVals = [...new Set(data.map(item => item[field]).filter(Boolean))];
                            if (uniqueVals.length > 0) {
                                box.innerHTML = uniqueVals.map(v => {
                                    const safeHTML = app.utils.cleanText(v);
                                    const safeJS = v.replace(/'/g, "\\'").replace(/"/g, '&quot;');
                                    return `<div class="suggestion-item" onmousedown="event.preventDefault(); const inp = document.getElementById('${inputId}'); inp.value = '${safeJS}'; document.getElementById('${suggestionId}').classList.remove('active'); inp.dispatchEvent(new Event('input')); inp.dispatchEvent(new Event('change'));">${safeHTML}</div>`;
                                }).join('');
                                box.classList.add('active');
                            } else { box.classList.remove('active'); }
                        } else { box.classList.remove('active'); }
                    } catch (e) {
                        if (e.name !== 'AbortError' && e.message !== 'The user aborted a request.') console.log("Suggestion error:", e.message);
                    }
                },

                loadAnnouncements: () => {
                    app.newsboard.init();
                },

                /* --- CODE THÊM VÀO: TÍNH TOP VÀ RENDER BADGE --- */
                fetchTopUploaders: async () => {
                    // Lấy tất cả uploader_id của ảnh đã duyệt để đếm
                    const { data, error } = await window.sb
                        .from('photos')
                        .select('uploader_id')
                        .eq('status', 'approved');

                    if (error || !data) return;

                    const counts = {};
                    data.forEach(p => {
                        if (p.uploader_id) counts[p.uploader_id] = (counts[p.uploader_id] || 0) + 1;
                    });

                    // Sắp xếp giảm dần theo số lượng
                    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);

                    app.topUploaders = {};
                    if (sorted.length > 0) app.topUploaders[sorted[0][0]] = 1; // Top 1
                    if (sorted.length > 1) app.topUploaders[sorted[1][0]] = 2; // Top 2
                    if (sorted.length > 2) app.topUploaders[sorted[2][0]] = 3; // Top 3
                },

                getBadgesHTML: (userId, role) => {
                    let html = '';
                    // Badge Admin/Manager
                    if (role === 'admin' || role === 'manager') {
                        const badgeClass = role === 'manager' ? 'badge-manager' : 'badge-admin';
                        const badgeText = role === 'manager' ? 'Manager' : 'Admin';
                        const badgeTitle = role === 'manager' ? 'Quản lý hệ thống' : 'Administrator';
                        html += `<span class="badge-shiny ${badgeClass}" title="${badgeTitle}"><i class="fa-solid fa-shield-halved mr-1 text-[10px]"></i> ${badgeText}</span>`;
                    }
                    // Badge Top
                    if (userId && app.topUploaders[userId]) {
                        const rank = app.topUploaders[userId];
                        if (rank === 1) html += `<span class="badge-shiny badge-top1" title="Top 1 Uploader"><i class="fa-solid fa-crown mr-1 text-[10px]"></i> Top 1</span>`;
                        else if (rank === 2) html += `<span class="badge-shiny badge-top2" title="Top 2 Uploader"><i class="fa-solid fa-medal mr-1 text-[10px]"></i> Top 2</span>`;
                        else if (rank === 3) html += `<span class="badge-shiny badge-top3" title="Top 3 Uploader"><i class="fa-solid fa-award mr-1 text-[10px]"></i> Top 3</span>`;
                    }
                    return html;
                }
                /* ----------------------------------------------- */
            },

            auth: {
                mode: 'login', // Đồng bộ với AlpineJS

                submitForm: async (e) => {
                    e.preventDefault();

                    // Xử lý reCAPTCHA (Tránh nhầm với recaptcha ở trang upload)
                    const authRecaptchaNode = document.querySelector('#auth .g-recaptcha-response');
                    const captchaResponse = authRecaptchaNode ? authRecaptchaNode.value : '';

                    if (!captchaResponse) {
                        return app.ui.showAlert("Vui lòng xác nhận 'Tôi không phải là người máy' (Recaptcha).");
                    }

                    const email = document.getElementById('auth-email').value.trim();
                    const password = document.getElementById('auth-password').value;
                    const msgEl = document.getElementById('auth-msg');
                    const btn = document.getElementById('auth-submit-btn');

                    const originalHTML = btn.innerHTML; // Lưu lại HTML gốc (chứa Alpine x-text)

                    msgEl.innerText = "";
                    btn.disabled = true;
                    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang xử lý...`;

                    try {
                        if (app.auth.mode === 'login') {
                            const { data, error } = await window.sb.auth.signInWithPassword({ email, password });
                            if (error) throw error;

                            await app.setUser(data.user);
                            app.ui.showAlert("Đăng nhập thành công!", () => { window.location.href = '/'; });

                        } else if (app.auth.mode === 'register') {
                            const username = document.getElementById('auth-username').value.trim();
                            if (!username) throw new Error("Vui lòng nhập tên hiển thị.");
                            if (username.length < 3 || username.length > 20) throw new Error("Tên hiển thị từ 3 đến 20 ký tự.");

                            const { data, error } = await window.sb.auth.signUp({
                                email,
                                password,
                                options: { data: { username: username } }
                            });

                            if (error) throw error;

                            app.ui.showAlert("Đăng ký thành công! Đang chuyển hướng...", () => { window.location.href = '/'; });
                            if (data.session) await app.setUser(data.user);

                        } else if (app.auth.mode === 'forgot') {
                            const { error } = await window.sb.auth.resetPasswordForEmail(email);
                            if (error) throw error;
                            app.ui.showAlert("Link khôi phục mật khẩu đã được gửi vào email của bạn.");
                        }
                    } catch (err) {
                        let errorMsg = err.message;
                        if (errorMsg === 'Invalid login credentials') errorMsg = 'Sai email hoặc mật khẩu.';
                        if (errorMsg === 'User already registered') errorMsg = 'Email này đã được đăng ký.';
                        if (errorMsg.includes('Password should be at least')) errorMsg = 'Mật khẩu phải từ 6 ký tự trở lên.';
                        msgEl.innerText = errorMsg;

                        // Reset recaptcha nếu lỗi để user có thể thử lại
                        if (window.grecaptcha) grecaptcha.reset();
                    } finally {
                        btn.disabled = false;
                        btn.innerHTML = originalHTML; // Khôi phục lại UI ban đầu của Alpine
                    }
                },

                check: () => {
                    // Chuyển hướng đến Auth Page thay vì bật Popup
                    window.location.href = '/auth';
                },

                close: () => {
                    // Không còn popup, chỉ giữ lại để không bị lỗi khi gọi ở setUser
                    return;
                },

                logout: async () => {
                    await window.sb.auth.signOut();
                    window.location.href = '/';
                },
                changePassword: async () => {
                    const newPass = document.getElementById('cp-new').value;
                    if (!newPass || newPass.length < 6) return app.ui.showAlert("Mật khẩu mới phải ít nhất 6 ký tự.");
                    const { error } = await window.sb.auth.updateUser({ password: newPass });
                    if (error) app.ui.showAlert(error.message);
                    else { app.ui.showAlert("Đã đổi mật khẩu!"); document.getElementById('change-pass-form').classList.add('hidden'); }
                },
                updateAvatar: () => {
                    if (!app.user) return;

                    // Lấy nút để hiện trạng thái tải
                    const updateAvatarBtn = document.getElementById('update-avatar-btn');

                    // Tạo một input file ẩn để mở hộp thoại chọn ảnh
                    const fileInput = document.createElement('input');
                    fileInput.type = 'file';
                    fileInput.accept = 'image/jpeg, image/png, image/webp';
                    
                    fileInput.onchange = async (e) => {
                        const file = e.target.files[0];
                        if (!file) return;

                        // Giới hạn dung lượng < 3MB
                        if (file.size > 3 * 1024 * 1024) {
                            return app.utils.showToast('Ảnh quá lớn! Vui lòng chọn ảnh dưới 3MB.', 'error');
                        }

                        const btnOriginalText = updateAvatarBtn ? updateAvatarBtn.innerHTML : '';
                        if (updateAvatarBtn) {
                            updateAvatarBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang tải...';
                            updateAvatarBtn.disabled = true;
                        }
                        app.utils.showToast('Đang tải ảnh lên...', 'info');

                        try {
                            // Chuyển file thành Base64 để gửi lên API
                            const reader = new FileReader();
                            reader.readAsDataURL(file);
                            reader.onload = async () => {
                                const base64Image = reader.result;

                                // Gọi API upload (gửi kèm cờ isAvatar: true)
                                const res = await fetch('/api/upload', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                        imageBase64: base64Image,
                                        userId: app.user.id,
                                        isAvatar: true // Bật cờ này để API biết là upload Avatar
                                    })
                                });

                                const data = await res.json();
                                
                                if (data.success) {
                                    app.user.user_metadata.avatar_url = data.url;
                                    
                                    // Cập nhật lại UI hiển thị ngay lập tức (dùng link proxy để load nhanh)
                                    const proxiedUrl = app.utils.getProxiedUrl(data.url);
                                    const avatarImg = document.getElementById('acc-avatar-img');
                                    const avatarIcon = document.getElementById('acc-avatar-icon');
                                    if (avatarImg && avatarIcon) {
                                        avatarImg.src = proxiedUrl;
                                        avatarImg.classList.remove('hidden');
                                        avatarIcon.classList.add('hidden');
                                    }
                                    
                                    app.utils.showToast('Cập nhật ảnh đại diện thành công!', 'success');
                                } else {
                                    throw new Error(data.error || 'Lỗi upload');
                                }
                            };
                        } catch (error) {
                            console.error('Avatar update error:', error);
                            app.utils.showToast('Cập nhật thất bại: ' + error.message, 'error');
                        } finally {
                            if (updateAvatarBtn) {
                                updateAvatarBtn.innerHTML = btnOriginalText || '<i class="fa-solid fa-check"></i>';
                                updateAvatarBtn.disabled = false;
                            }
                        }
                    };
                    
                    // Kích hoạt việc chọn file
                    fileInput.click();
                },

                resetAvatar: async () => {
                    if (!app.user) return;
                    try {
                        const { error } = await window.sb.from('profiles').update({ avatar_url: null }).eq('id', app.user.id);
                        if (error) throw error;

                        app.ui.showAlert("Đã reset Avatar về mặc định!");
                        app.views.loadAccount();
                    } catch (err) {
                        app.ui.showAlert("Lỗi: " + err.message);
                    }
                },

                changeUsername: () => {
                    if (!app.user) return;
                    const newName = document.getElementById('new-username-input').value.trim();

                    if (!newName) return app.ui.showAlert("Vui lòng nhập Username mới.");
                    if (newName.length < 3) return app.ui.showAlert("Username phải dài từ 3 ký tự trở lên.");
                    if (newName.length > 20) return app.ui.showAlert("Username quá dài (Tối đa 20 ký tự).");

                    // Bật Popup cảnh báo với 2 nút OK/Hủy
                    app.ui.showAlert(
                        "DỪNG LẠI ĐÃ! Đổi username có thể sẽ khiến bạn mất quyền bảo hộ bản quyền cho những ảnh đã đăng vì không thể đổi watermark trên ảnh. Bạn chắc chứ?",
                        async () => {
                            // Hàm này chạy khi bấm OK
                            try {
                                // 1. Update bảng profiles
                                const { error: dbError } = await window.sb.from('profiles').update({ username: newName }).eq('id', app.user.id);
                                if (dbError) {
                                    if (dbError.code === '23505') throw new Error("Tên này đã có người sử dụng!");
                                    throw dbError;
                                }

                                // 2. Update metadata của Supabase Auth
                                await window.sb.auth.updateUser({ data: { username: newName } });

                                app.ui.showAlert("Đổi Username thành công!");
                                document.getElementById('new-username-input').value = '';
                                document.getElementById('nav-username').innerText = newName;
                                app.views.loadAccount();
                            } catch (err) {
                                app.ui.showAlert("Lỗi: " + err.message);
                            }
                        },
                        () => {
                            // Hàm này chạy khi bấm Hủy (Không làm gì cả)
                            console.log("Đã hủy đổi username");
                        },
                        {
                            btnOkText: "OK",
                            btnCancelText: "Hủy",
                            title: "Cảnh báo"
                        }
                    );
                },

                showUUID: () => {
                    if (!app.user) return;

                    const uuidForm = document.getElementById('show-uuid-form');

                    if (!uuidForm.classList.contains('hidden')) {
                        uuidForm.classList.add('hidden');
                        return;
                    }

                    app.ui.showAlert(
                        "CẢNH BÁO BẢO MẬT: Mã định danh (UUID) dùng để Admin tra cứu tài khoản của bạn.<br><br><b class='text-red-600'>Vui lòng CHỈ chia sẻ UUID trên các kênh hỗ trợ chính thức được công nhận của VNBUSARCHIVE. Tuyệt đối không gửi cho người lạ!</b>",
                        () => {
                            uuidForm.classList.remove('hidden');
                            document.getElementById('user-uuid-input').value = app.user.id;
                        },
                        () => {
                            uuidForm.classList.add('hidden');
                        },
                        {
                            countdown: true,
                            btnOkText: "Tôi đã hiểu",
                            btnCancelText: "Hủy",
                            title: "Xác nhận hiển thị UUID"
                        }
                    );
                },

                copyUUID: () => {
                    const uuidInput = document.getElementById('user-uuid-input');
                    const copyBtn = document.getElementById('btn-copy-uuid');

                    if (!uuidInput.value) return;

                    navigator.clipboard.writeText(uuidInput.value).then(() => {
                        const originalHTML = copyBtn.innerHTML;
                        copyBtn.innerHTML = '<i class="fa-solid fa-check"></i>';
                        copyBtn.classList.replace('bg-black', 'bg-green-600');
                        copyBtn.classList.replace('hover:bg-gray-800', 'hover:bg-green-700');

                        setTimeout(() => {
                            copyBtn.innerHTML = originalHTML;
                            copyBtn.classList.replace('bg-green-600', 'bg-black');
                            copyBtn.classList.replace('hover:bg-green-700', 'hover:bg-gray-800');
                        }, 2000);
                    }).catch(() => {
                        app.ui.showAlert("Trình duyệt không hỗ trợ copy tự động. Vui lòng bôi đen và copy thủ công.");
                        uuidInput.select();
                    });
                }
            },

            ui: {
                alertInterval: null,
                showAlert: (msg, okCallback = null, cancelCallback = null, options = {}) => {
                    if (app.ui.alertInterval) clearInterval(app.ui.alertInterval);

                    document.getElementById('custom-alert-msg').innerHTML = msg;

                    const modal = document.getElementById('custom-alert-modal');
                    const content = document.getElementById('custom-alert-content');
                    const titleEl = document.getElementById('custom-alert-title');
                    const imgEl = document.getElementById('custom-alert-img');
                    const okBtn = document.getElementById('custom-alert-ok-btn');
                    const cancelBtn = document.getElementById('custom-alert-cancel-btn');
                    const iconBox = document.getElementById('custom-alert-icon');

                    if (titleEl) titleEl.innerText = options.title || "Thông báo";
                    if (iconBox) iconBox.style.display = options.hideButtons ? 'none' : 'flex';

                    if (okBtn) {
                        let defaultText = options.btnOkText || "Đồng ý";
                        okBtn.style.display = options.hideButtons ? 'none' : '';

                        if (options.countdown) {
                            okBtn.disabled = true;
                            okBtn.classList.add('opacity-50', 'cursor-not-allowed');
                            let timeLeft = 3;
                            okBtn.innerText = `${defaultText} (${timeLeft})`;

                            app.ui.alertInterval = setInterval(() => {
                                timeLeft--;
                                if (timeLeft <= 0) {
                                    clearInterval(app.ui.alertInterval);
                                    okBtn.disabled = false;
                                    okBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                                    okBtn.innerText = defaultText;
                                } else {
                                    okBtn.innerText = `${defaultText} (${timeLeft})`;
                                }
                            }, 1000);
                        } else {
                            okBtn.disabled = false;
                            okBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                            okBtn.innerText = defaultText;
                        }
                    }

                    if (imgEl) {
                        if (options.imgSrc) {
                            imgEl.src = options.imgSrc;
                            imgEl.classList.remove('hidden');
                        } else {
                            imgEl.src = "";
                            imgEl.classList.add('hidden');
                        }
                    }

                    if (cancelCallback || options.btnCancelText) {
                        cancelBtn.classList.remove('hidden');
                        cancelBtn.innerText = options.btnCancelText || "Hủy";
                        cancelBtn.style.display = options.hideButtons ? 'none' : '';
                        app.alertCancelCallback = cancelCallback || (() => { });
                    } else {
                        cancelBtn.classList.add('hidden');
                        cancelBtn.style.display = '';
                        app.alertCancelCallback = null;
                    }

                    modal.classList.remove('hidden');
                    content.classList.remove('modal-content-leave');
                    content.classList.add('modal-content-enter');
                    app.alertCallback = okCallback;
                    app.ui.lockScroll();
                },
                closeAlert: (isOk) => {
                    if (app.ui.alertInterval) clearInterval(app.ui.alertInterval);
                    const modal = document.getElementById('custom-alert-modal');
                    const content = document.getElementById('custom-alert-content');

                    content.classList.remove('modal-content-enter');
                    content.classList.add('modal-content-leave');

                    setTimeout(() => {
                        modal.classList.add('hidden');
                        content.classList.remove('modal-content-leave');
                        app.ui.unlockScroll();

                        if (isOk && app.alertCallback) {
                            app.alertCallback();
                        } else if (!isOk && app.alertCancelCallback) {
                            app.alertCancelCallback();
                        }

                        app.alertCallback = null;
                        app.alertCancelCallback = null;
                    }, 200);
                },
                showUploadInfo: () => {
                    const modal = document.getElementById('upload-info-modal');
                    const content = document.getElementById('upload-info-content');
                    modal.classList.remove('hidden');
                    content.classList.remove('modal-content-leave');
                    content.classList.add('modal-content-enter');
                    app.ui.lockScroll();
                },
                closeUploadInfo: () => {
                    const modal = document.getElementById('upload-info-modal');
                    const content = document.getElementById('upload-info-content');
                    content.classList.remove('modal-content-enter');
                    content.classList.add('modal-content-leave');
                    setTimeout(() => {
                        modal.classList.add('hidden');
                        content.classList.remove('modal-content-leave');
                        app.ui.unlockScroll();
                    }, 200);
                },
                showPrompt: (msg, defaultValue = '', callback) => {
                    const modal = document.getElementById('custom-prompt-modal');
                    const content = document.getElementById('custom-prompt-content');
                    const titleEl = document.getElementById('custom-prompt-title');
                    const msgEl = document.getElementById('custom-prompt-msg');
                    const inputEl = document.getElementById('custom-prompt-input');
                    const okBtn = document.getElementById('custom-prompt-ok-btn');

                    titleEl.innerText = "Nhập thông tin";
                    msgEl.innerText = msg;
                    inputEl.value = defaultValue;

                    modal.classList.remove('hidden');
                    content.classList.remove('modal-content-leave');
                    content.classList.add('modal-content-enter');
                    app.promptCallback = callback;
                    app.ui.lockScroll();

                    // Focus on input after animation
                    setTimeout(() => {
                        inputEl.focus();
                        inputEl.select();
                    }, 200);

                    // Handle enter key
                    inputEl.onkeydown = (e) => {
                        if (e.key === 'Enter') {
                            app.ui.closePrompt(true);
                        }
                    };

                    // Handle OK button
                    okBtn.onclick = () => {
                        if (!inputEl.value.trim()) {
                            alert("Vui lòng nhập nội dung, không được để trống!");
                            return;
                        }
                        app.ui.closePrompt(true);
                    };
                },
                closePrompt: (isOk) => {
                    const modal = document.getElementById('custom-prompt-modal');
                    const content = document.getElementById('custom-prompt-content');
                    const inputEl = document.getElementById('custom-prompt-input');

                    content.classList.remove('modal-content-enter');
                    content.classList.add('modal-content-leave');

                    setTimeout(() => {
                        modal.classList.add('hidden');
                        content.classList.remove('modal-content-leave');
                        app.ui.unlockScroll();

                        if (isOk && app.promptCallback) {
                            const value = inputEl.value.trim();
                            app.promptCallback(value);
                        }

                        app.promptCallback = null;
                        inputEl.value = '';
                    }, 200);
                },

                toggleDenySection: (section) => {
                    app.activeDenySection = section; // Lưu lại xem đang mở Đảo nào

                    const quickSection = document.getElementById('deny-section-quick');
                    const customSection = document.getElementById('deny-section-custom');
                    const btnQuick = document.getElementById('btn-deny-quick');
                    const btnCustom = document.getElementById('btn-deny-custom');

                    if (section === 'quick') {
                        // Hiện Đảo 1, ẩn Đảo 2
                        quickSection.classList.remove('hidden');
                        customSection.classList.add('hidden');

                        // Đổi nút 1 thành Đen, nút 2 thành Trắng
                        btnQuick.className = "w-full bg-black text-white p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-black";
                        btnCustom.className = "w-full bg-white text-gray-700 p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-gray-300 hover:bg-gray-50 hover:text-black";

                        // Xóa dữ liệu của Đảo 2 để tránh rác
                        document.getElementById('deny-custom-input').value = '';
                    } else if (section === 'custom') {
                        // Ẩn Đảo 1, hiện Đảo 2
                        quickSection.classList.add('hidden');
                        customSection.classList.remove('hidden');

                        // Đổi nút 2 thành Đen, nút 1 thành Trắng
                        btnQuick.className = "w-full bg-white text-gray-700 p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-gray-300 hover:bg-gray-50 hover:text-black";
                        btnCustom.className = "w-full bg-black text-white p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-black";

                        // Bỏ tích tất cả checkbox của Đảo 1 để tránh rác
                        document.querySelectorAll('.deny-quick-cb').forEach(cb => cb.checked = false);
                    }
                },

                showDenyPrompt: (titleStr, callback) => {
                    const modal = document.getElementById('deny-prompt-modal');
                    const content = document.getElementById('deny-prompt-content');
                    const titleEl = document.getElementById('deny-prompt-title');
                    const okBtn = document.getElementById('deny-prompt-ok-btn');
                    const customInput = document.getElementById('deny-custom-input');

                    // Set lại tiêu đề
                    titleEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation mr-2"></i>${titleStr || 'Từ chối ảnh'}`;

                    // Reset sạch sẽ dữ liệu cũ
                    customInput.value = '';
                    document.querySelectorAll('.deny-quick-cb').forEach(cb => cb.checked = false);

                    // Mặc định luôn bật Đảo 1 (Lí do nhanh) khi vừa mở popup
                    app.ui.toggleDenySection('quick');

                    modal.classList.remove('hidden');
                    content.classList.remove('modal-content-leave');
                    content.classList.add('modal-content-enter');
                    app.denyPromptCallback = callback;
                    app.ui.lockScroll();

                    // Khi ấn XÁC NHẬN
                    okBtn.onclick = () => {
                        let reasonString = '';

                        // KIỂM TRA ĐỘC QUYỀN: Chỉ lấy dữ liệu của cái đang mở
                        if (app.activeDenySection === 'quick') {
                            const selectedChecks = Array.from(document.querySelectorAll('.deny-quick-cb:checked')).map(cb => cb.value);
                            if (selectedChecks.length === 0) {
                                alert("Vui lòng chọn ít nhất một lý do từ danh sách!");
                                return;
                            }
                            reasonString = selectedChecks.join(' + '); // Nối các lỗi bằng dấu +

                        } else if (app.activeDenySection === 'custom') {
                            const customText = customInput.value.trim();
                            if (!customText) {
                                alert("Vui lòng nhập lý do từ chối cụ thể!");
                                document.getElementById('deny-custom-input').focus();
                                return;
                            }
                            reasonString = customText;
                        }

                        app.ui.closeDenyPrompt(true, reasonString);
                    };
                },

                closeDenyPrompt: (isOk, reasonString = '') => {
                    const modal = document.getElementById('deny-prompt-modal');
                    const content = document.getElementById('deny-prompt-content');

                    content.classList.remove('modal-content-enter');
                    content.classList.add('modal-content-leave');

                    setTimeout(() => {
                        modal.classList.add('hidden');
                        content.classList.remove('modal-content-leave');
                        app.ui.unlockScroll();

                        if (isOk && app.denyPromptCallback) {
                            app.denyPromptCallback(reasonString);
                        }
                        app.denyPromptCallback = null;
                    }, 200);
                },
                showUploadProgress: () => {
                    const modal = document.getElementById('upload-progress-modal');
                    const content = document.getElementById('up-progress-content');
                    const circle = document.getElementById('up-progress-circle');
                    const text = document.getElementById('up-progress-text');
                    const title = document.getElementById('up-progress-title');
                    const desc = document.getElementById('up-progress-desc');
                    const errorBox = document.getElementById('up-progress-error');
                    const actions = document.getElementById('up-progress-actions');

                    // Reset trạng thái DOM về 0%
                    circle.style.transition = 'none';
                    circle.setAttribute('stroke-dashoffset', '339.29');
                    circle.setAttribute('stroke', '#18181b');

                    text.innerHTML = '0%';
                    text.className = 'absolute inset-0 flex items-center justify-center text-2xl font-bold text-black';
                    title.innerText = 'Ảnh đang được upload...';
                    title.className = 'text-lg font-bold text-gray-900 mb-1';
                    desc.innerText = 'Vui lòng không rời khỏi trang';
                    errorBox.classList.add('hidden');
                    actions.classList.add('hidden');
                    actions.innerHTML = '';

                    // Mở popup kèm animation
                    modal.classList.remove('hidden');
                    content.classList.remove('modal-content-leave');

                    // Ép trình duyệt không bị lỗi mờ (Repaint Bug)
                    content.style.opacity = '1';
                    content.classList.add('modal-content-enter');
                    app.ui.lockScroll();

                    // Kích hoạt thanh tiến trình chạy tới 80% sau một độ trễ nhỏ
                    setTimeout(() => {
                        circle.style.transition = 'stroke-dashoffset 1.5s ease-out, stroke 0.5s ease';
                        circle.setAttribute('stroke-dashoffset', '67.85'); // 80%

                        // Hiệu ứng số đếm từ 0 lên 80
                        let progress = 0;
                        const interval = setInterval(() => {
                            progress += 2;
                            if (progress >= 80) {
                                progress = 80;
                                clearInterval(interval);
                            }
                            if (text.innerText.includes('%')) {
                                text.innerText = progress + '%';
                            }
                        }, 30);
                    }, 150);
                },

                updateUploadSuccess: () => {
                    const circle = document.getElementById('up-progress-circle');
                    const text = document.getElementById('up-progress-text');
                    const title = document.getElementById('up-progress-title');
                    const desc = document.getElementById('up-progress-desc');
                    const actions = document.getElementById('up-progress-actions');

                    // Cho thanh tiến trình đầy 100%
                    circle.style.transition = 'stroke-dashoffset 0.8s ease-out, stroke 0.5s ease';
                    circle.setAttribute('stroke-dashoffset', '0');
                    circle.setAttribute('stroke', '#16a34a'); // Xanh lá

                    // Đếm số nốt phần còn lại từ 80 -> 100 rồi bung dấu Check
                    let current = parseInt(text.innerText) || 80;
                    const interval = setInterval(() => {
                        current += 2;
                        if (current >= 100) {
                            clearInterval(interval);
                            text.innerHTML = '<i class="fa-solid fa-check"></i>';
                            text.classList.replace('text-black', 'text-green-600');
                            text.classList.add('text-4xl', 'modal-content-enter'); // Animation póp nhẹ dấu check
                        } else {
                            if (text.innerText.includes('%')) text.innerText = current + '%';
                        }
                    }, 20);

                    title.innerText = 'Ảnh đã upload thành công';
                    title.classList.replace('text-gray-900', 'text-green-600');
                    desc.innerText = 'Ảnh sẽ xuất hiện sau khi được admin duyệt!';

                    actions.innerHTML = `
                        <button onclick="window.location.href = '/upload';" class="flex-1 bg-white border border-gray-300 text-gray-700 py-2.5 rounded-md font-bold text-xs hover:bg-gray-50 transition shadow-sm">Upload thêm</button>
                        <button onclick="window.location.href = '/';" class="flex-1 bg-black text-white py-2.5 rounded-md font-bold text-xs hover:bg-gray-800 transition shadow-sm">Trang chủ</button>
                    `;
                    actions.classList.remove('hidden');
                },

                updateUploadError: (errMsg) => {
                    const circle = document.getElementById('up-progress-circle');
                    const text = document.getElementById('up-progress-text');
                    const title = document.getElementById('up-progress-title');
                    const desc = document.getElementById('up-progress-desc');
                    const errorBox = document.getElementById('up-progress-error');
                    const actions = document.getElementById('up-progress-actions');

                    // Cho thanh tiến trình giật ngược về 0%
                    circle.style.transition = 'stroke-dashoffset 0.5s ease-out, stroke 0.5s ease';
                    circle.setAttribute('stroke-dashoffset', '339.29'); // Về 0
                    circle.setAttribute('stroke', '#dc2626'); // Đỏ

                    // Tụt số nhanh từ 80 -> 0 rồi bung dấu chấm than !
                    let current = parseInt(text.innerText) || 80;
                    const interval = setInterval(() => {
                        current -= 5;
                        if (current <= 0) {
                            clearInterval(interval);
                            text.innerHTML = '<i class="fa-solid fa-exclamation"></i>';
                            text.classList.replace('text-black', 'text-red-600');
                            text.classList.add('text-4xl', 'modal-content-enter'); // Animation póp nhẹ
                        } else {
                            if (text.innerText.includes('%')) text.innerText = current + '%';
                        }
                    }, 10);

                    title.innerText = 'Ảnh upload không thành công';
                    title.classList.replace('text-gray-900', 'text-red-600');
                    desc.innerHTML = 'Vui lòng chụp lại màn hình và báo cáo với Admin tại phần chat CSKH nếu có thể.';

                    errorBox.innerText = errMsg;
                    errorBox.classList.remove('hidden');

                    actions.innerHTML = `
                        <button onclick="window.location.href = '/upload';" class="flex-1 bg-white border border-gray-300 text-gray-700 py-2.5 rounded-md font-bold text-xs hover:bg-gray-50 transition shadow-sm">Thử lại</button>
                        <button onclick="window.location.href = '/';" class="flex-1 bg-black text-white py-2.5 rounded-md font-bold text-xs hover:bg-gray-800 transition shadow-sm">Trang chủ</button>
                    `;
                    actions.classList.remove('hidden');
                },

                closeUploadProgress: () => {
                    const modal = document.getElementById('upload-progress-modal');
                    modal.classList.add('hidden');
                    app.ui.unlockScroll();
                },
                lockScroll: () => document.body.classList.add('no-scroll'),
                unlockScroll: () => document.body.classList.remove('no-scroll')
            }
        };

        document.addEventListener('DOMContentLoaded', () => {
            app.init();
        });
    </script>

    <!--Start of Intergram Script-->
    <script>
        window.intergramId = "6988616018";
        window.intergramCustomizations = {
            titleClosed: 'Chat đã được đóng',
            titleOpen: 'Chat đã được mở',
            introMessage: 'Xin chào! 👋 Chúng tôi có thể giúp gì cho bạn hôm nay? 😁',
            autoResponse: 'Cảm ơn bạn đã liên hệ VNBUSARCHIVE 😆 Bạn sẽ nhận được phản hồi từ admin sớm!',
            autoNoResponse: 'Uh oh, có vẻ chưa có admin nào online cả 😦 Bạn đợi chút nhé!',
            mainColor: "#00ACF0",
            alwaysUseFloatingButton: true
        };
    </script>
    <script id="intergram" type="text/javascript" src="https://www.intergram.xyz/js/widget.js"></script>
    <!--End of Intergram Script-->

</body>

</html>
