// objects-viewer.js - Specialized viewer for MyVerse objects

class ObjectsViewer {
    constructor(data) {
        this.data = data;
        this.objectTypes = ['characters', 'items', 'locations', 'scenes', 'resource_manifests', 'eras', 'chronicle_events'];
        this.resourceMappings = this.collectResourceMappings();
    }

    collectResourceMappings() {
        const mappings = {};
        const manifests = this.data.objects && this.data.objects.resource_manifests;

        if (!manifests) {
            return mappings;
        }

        Object.values(manifests).forEach((manifest) => {
            Object.assign(mappings, manifest.mappings || {});
        });

        return mappings;
    }

    resolveAssetUrl(resourceKey) {
        if (!resourceKey) {
            return null;
        }

        const assetPath = this.resourceMappings[resourceKey];
        if (!assetPath) {
            return null;
        }

        if (/^https?:\/\//.test(assetPath) || assetPath.startsWith('/')) {
            return assetPath;
        }

        return `/${assetPath}`;
    }

    render(container) {
        container.innerHTML = '';

        const nav = this.createNavigation();
        container.appendChild(nav);

        const content = document.createElement('div');
        content.id = 'objects-content';
        container.appendChild(content);

        // Show all objects by default
        this.showAllObjects(content);
    }

    createNavigation() {
        const nav = document.createElement('div');
        nav.className = 'objects-nav';

        const allBtn = document.createElement('button');
        allBtn.textContent = 'All Objects';
        allBtn.onclick = () => this.showAllObjects(document.getElementById('objects-content'));
        nav.appendChild(allBtn);

        this.objectTypes.forEach(type => {
            const btn = document.createElement('button');
            btn.textContent = type.charAt(0).toUpperCase() + type.slice(1);
            btn.onclick = () => this.showObjectType(document.getElementById('objects-content'), type);
            nav.appendChild(btn);
        });

        return nav;
    }

    showAllObjects(container) {
        container.innerHTML = '<h3>All Objects</h3>';
        const summary = this.createObjectsSummary();
        container.appendChild(summary);
    }

    showObjectType(container, type) {
        container.innerHTML = `<h3>${type.charAt(0).toUpperCase() + type.slice(1)}</h3>`;

        const objects = this.data.objects[type];
        if (!objects || Object.keys(objects).length === 0) {
            container.innerHTML += '<p>No objects of this type.</p>';
            return;
        }

        const layout = document.createElement('div');
        layout.className = 'objects-layout';

        const list = document.createElement('div');
        list.className = 'object-list';

        const detail = document.createElement('div');
        detail.className = 'object-detail-panel';
        detail.innerHTML = '<p class="detail-placeholder">Select an object to view details.</p>';

        Object.entries(objects).forEach(([id, obj]) => {
            const item = this.createObjectItem(id, obj, detail);
            list.appendChild(item);
        });

        layout.appendChild(list);
        layout.appendChild(detail);
        container.appendChild(layout);
    }

    createObjectsSummary() {
        const summary = document.createElement('div');
        summary.className = 'objects-summary';

        this.objectTypes.forEach(type => {
            const count = this.data.objects[type] ? Object.keys(this.data.objects[type]).length : 0;
            const item = document.createElement('div');
            item.className = 'summary-item';
            item.innerHTML = `<strong>${type}:</strong> ${count} objects`;
            item.onclick = () => this.showObjectType(document.getElementById('objects-content'), type);
            item.style.cursor = 'pointer';
            summary.appendChild(item);
        });

        return summary;
    }

    createObjectItem(id, obj, detailContainer) {
        const item = document.createElement('div');
        item.className = 'object-item';
        item.setAttribute('data-id', id);

        const header = this.createObjectHeader(id, obj);
        header.onclick = () => this.selectObject(item, detailContainer, id, obj);

        item.appendChild(header);

        return item;
    }

    createObjectHeader(id, obj) {
        const header = document.createElement('div');
        header.className = 'object-header';

        const title = document.createElement('div');
        title.className = 'object-title';

        const name = document.createElement('strong');
        name.textContent = obj.display_name || id;

        const meta = document.createElement('small');
        meta.textContent = ` (${id})`;

        title.appendChild(name);
        title.appendChild(meta);

        if (obj.tags && obj.tags.length > 0) {
            const tags = document.createElement('div');
            tags.className = 'object-tags';
            tags.textContent = obj.tags.join(', ');
            title.appendChild(tags);
        }

        header.appendChild(title);

        return header;
    }

    selectObject(item, detailContainer, id, obj) {
        const list = item.parentElement;
        if (list) {
            list.querySelectorAll('.object-item').forEach((candidate) => {
                candidate.classList.remove('selected');
            });
        }

        item.classList.add('selected');
        this.renderObjectDetails(detailContainer, id, obj);
    }

    showObjectById(type, id) {
        const content = document.getElementById('objects-content');
        this.showObjectType(content, type);

        const objectItem = document.querySelector(`[data-id="${id}"]`);
        const detailPanel = document.querySelector('.object-detail-panel');
        const obj = this.data.objects[type] && this.data.objects[type][id];

        if (objectItem && detailPanel && obj) {
            objectItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            objectItem.classList.add('highlight');
            setTimeout(() => objectItem.classList.remove('highlight'), 2000);
            this.selectObject(objectItem, detailPanel, id, obj);
        }
    }

    renderObjectDetails(container, id, obj) {
        container.innerHTML = '';

        if (obj.type === 'character') {
            this.renderCharacterDetails(container, id, obj);
            return;
        }

        const title = document.createElement('div');
        title.className = 'detail-title';

        const name = document.createElement('h3');
        name.textContent = obj.display_name || id;

        const meta = document.createElement('div');
        meta.className = 'detail-meta';
        meta.textContent = `${obj.type} / ${id}`;

        title.appendChild(name);
        title.appendChild(meta);
        container.appendChild(title);

        if (obj.type === 'character') {
            const portrait = this.createCharacterPortrait(obj);
            if (portrait) {
                container.appendChild(portrait);
            }
        }

        const info = document.createElement('div');
        info.className = 'object-details';
        info.innerHTML = `
            <p><strong>Type:</strong> ${obj.type}</p>
            ${obj.tags ? `<p><strong>Tags:</strong> ${obj.tags.join(', ')}</p>` : ''}
            ${obj.text && obj.text.long ? `<p><strong>Description:</strong> ${obj.text.long}</p>` : ''}
            ${obj.text && obj.text.flavor ? `<p><em>${obj.text.flavor}</em></p>` : ''}
        `;
        container.appendChild(info);

        if (obj.attributes) {
            const attrs = document.createElement('div');
            attrs.className = 'object-details';
            attrs.innerHTML = '<h4>Attributes</h4><ul>';
            Object.entries(obj.attributes).forEach(([key, value]) => {
                attrs.innerHTML += `<li><strong>${key}:</strong> ${value}</li>`;
            });
            attrs.innerHTML += '</ul>';
            container.appendChild(attrs);
        }
    }

    renderCharacterDetails(container, id, obj) {
        const shell = document.createElement('div');
        shell.className = 'character-detail';

        const top = document.createElement('div');
        top.className = 'character-detail-top';

        const portraitColumn = document.createElement('div');
        portraitColumn.className = 'character-detail-portrait';

        const portrait = this.createCharacterPortrait(obj);
        if (portrait) {
            portraitColumn.appendChild(portrait);
        } else {
            portraitColumn.innerHTML = '<div class="portrait-missing">No portrait configured.</div>';
        }

        const infoColumn = document.createElement('div');
        infoColumn.className = 'character-detail-info';

        const title = document.createElement('div');
        title.className = 'detail-title';

        const name = document.createElement('h3');
        name.textContent = obj.display_name || id;

        const meta = document.createElement('div');
        meta.className = 'detail-meta';
        meta.textContent = `${obj.type} / ${id}`;

        title.appendChild(name);
        title.appendChild(meta);
        infoColumn.appendChild(title);

        const basics = document.createElement('div');
        basics.className = 'object-details';
        basics.innerHTML = `
            ${obj.tags ? `<p><strong>Tags:</strong> ${obj.tags.join(', ')}</p>` : ''}
            ${obj.life ? `<p><strong>Birth:</strong> ${this.formatTimePoint(obj.life.birth)}</p>` : ''}
            ${obj.life && obj.life.death ? `<p><strong>Death:</strong> ${this.formatTimePoint(obj.life.death)}</p>` : '<p><strong>Death:</strong> null</p>'}
            ${obj.visual && obj.visual.portrait_model ? `<p><strong>Portrait:</strong> ${obj.visual.portrait_model}</p>` : ''}
            ${obj.visual && obj.visual.battle_model ? `<p><strong>Battle Model:</strong> ${obj.visual.battle_model}</p>` : ''}
            ${obj.text && obj.text.flavor ? `<p><strong>Flavor:</strong> <em>${obj.text.flavor}</em></p>` : ''}
        `;
        infoColumn.appendChild(basics);

        if (obj.attributes) {
            const attrs = document.createElement('div');
            attrs.className = 'object-details character-attributes';
            attrs.innerHTML = '<h4>Attributes</h4><ul>';
            Object.entries(obj.attributes).forEach(([key, value]) => {
                attrs.innerHTML += `<li><strong>${key}:</strong> ${value}</li>`;
            });
            attrs.innerHTML += '</ul>';
            infoColumn.appendChild(attrs);
        }

        top.appendChild(portraitColumn);
        top.appendChild(infoColumn);
        shell.appendChild(top);

        const text = document.createElement('div');
        text.className = 'character-detail-text';
        text.textContent = obj.text && obj.text.long ? obj.text.long : '';
        shell.appendChild(text);

        container.appendChild(shell);
    }

    formatTimePoint(time) {
        if (!time) {
            return 'null';
        }

        const parts = [time.calendar || 'default'];
        if (time.year !== null && time.year !== undefined) {
            parts.push(String(time.year));
        }
        if (time.month !== null && time.month !== undefined) {
            parts.push(String(time.month).padStart(2, '0'));
        }
        if (time.day !== null && time.day !== undefined) {
            parts.push(String(time.day).padStart(2, '0'));
        }

        return `${parts.join('-')} (${time.precision})`;
    }

    createCharacterPortrait(obj) {
        const portraitKey = obj.visual && obj.visual.portrait_model;
        if (!portraitKey) {
            return null;
        }

        const portraitUrl = this.resolveAssetUrl(portraitKey);
        const wrapper = document.createElement('div');
        wrapper.className = 'character-portrait';

        if (!portraitUrl) {
            const missing = document.createElement('div');
            missing.className = 'portrait-missing';
            missing.append('Portrait resource not found: ');

            const code = document.createElement('code');
            code.textContent = portraitKey;
            missing.appendChild(code);

            wrapper.appendChild(missing);
            return wrapper;
        }

        const img = document.createElement('img');
        img.src = portraitUrl;
        img.alt = `${obj.display_name || obj.id} portrait`;
        img.loading = 'lazy';
        img.onclick = () => this.showImagePreview(portraitUrl, img.alt, portraitKey);

        const caption = document.createElement('div');
        caption.className = 'portrait-caption';
        caption.textContent = portraitKey;

        wrapper.appendChild(img);
        wrapper.appendChild(caption);
        return wrapper;
    }

    showImagePreview(imageUrl, altText, captionText) {
        const existing = document.querySelector('.image-preview');
        if (existing) {
            existing.remove();
        }

        const overlay = document.createElement('div');
        overlay.className = 'image-preview';

        const dialog = document.createElement('div');
        dialog.className = 'image-preview-dialog';
        dialog.onclick = (event) => event.stopPropagation();

        const close = document.createElement('button');
        close.className = 'image-preview-close';
        close.type = 'button';
        close.textContent = 'Close';

        const img = document.createElement('img');
        img.src = imageUrl;
        img.alt = altText;

        const caption = document.createElement('div');
        caption.className = 'image-preview-caption';
        caption.textContent = captionText || imageUrl;

        const closePreview = () => {
            overlay.remove();
            document.removeEventListener('keydown', handleKeydown);
        };

        const handleKeydown = (event) => {
            if (event.key === 'Escape') {
                closePreview();
            }
        };

        close.onclick = closePreview;
        overlay.onclick = closePreview;
        document.addEventListener('keydown', handleKeydown);

        dialog.appendChild(close);
        dialog.appendChild(img);
        dialog.appendChild(caption);
        overlay.appendChild(dialog);
        document.body.appendChild(overlay);
    }

}
