// search.js - Search functionality for MyVerse IR Viewer

class IRSearch {
    constructor(viewer) {
        this.viewer = viewer;
        this.searchInput = null;
        this.searchResults = null;
        this.currentResults = [];
    }

    init(container) {
        const searchDiv = document.createElement('div');
        searchDiv.className = 'search-container';

        this.searchInput = document.createElement('input');
        this.searchInput.type = 'text';
        this.searchInput.placeholder = 'Search objects by name, ID, or tags...';
        this.searchInput.className = 'search-input';

        this.searchInput.addEventListener('input', (e) => {
            this.performSearch(e.target.value);
        });

        searchDiv.appendChild(this.searchInput);

        this.searchResults = document.createElement('div');
        this.searchResults.className = 'search-results';
        searchDiv.appendChild(this.searchResults);

        container.insertBefore(searchDiv, container.firstChild);
    }

    performSearch(query) {
        if (!query.trim()) {
            this.searchResults.innerHTML = '';
            this.currentResults = [];
            return;
        }

        const results = this.searchObjects(query.toLowerCase());
        this.currentResults = results;
        this.displayResults(results);
    }

    searchObjects(query) {
        const results = [];

        if (!this.viewer.data || !this.viewer.data.objects) {
            return results;
        }

        Object.entries(this.viewer.data.objects).forEach(([type, objects]) => {
            Object.entries(objects).forEach(([id, obj]) => {
                const searchableText = [
                    obj.id,
                    obj.display_name,
                    obj.type,
                    ...(obj.tags || []),
                    ...(obj.text ? [obj.text.long, obj.text.flavor] : [])
                ].filter(Boolean).join(' ').toLowerCase();

                if (searchableText.includes(query)) {
                    results.push({
                        type,
                        id,
                        obj,
                        score: this.calculateRelevance(searchableText, query)
                    });
                }
            });
        });

        // Sort by relevance score
        results.sort((a, b) => b.score - a.score);
        return results;
    }

    calculateRelevance(text, query) {
        let score = 0;

        // Exact ID match gets highest score
        if (text.includes(` ${query} `) || text.startsWith(query + ' ')) {
            score += 10;
        }

        // Display name match
        if (text.includes(query)) {
            score += 5;
        }

        // Tag match
        if (text.includes(` ${query}`)) {
            score += 3;
        }

        // Partial match
        if (text.includes(query)) {
            score += 1;
        }

        return score;
    }

    displayResults(results) {
        this.searchResults.innerHTML = '';

        if (results.length === 0) {
            this.searchResults.innerHTML = '<p>No results found.</p>';
            return;
        }

        const resultList = document.createElement('div');
        resultList.className = 'result-list';

        results.forEach(result => {
            const item = document.createElement('div');
            item.className = 'result-item';
            item.innerHTML = `
                <div class="result-header">
                    <strong>${result.obj.display_name || result.id}</strong>
                    <small>(${result.id}) - ${result.type}</small>
                </div>
                <div class="result-meta">
                    ${result.obj.tags ? `Tags: ${result.obj.tags.join(', ')}` : ''}
                </div>
            `;

            item.addEventListener('click', () => {
                this.viewer.objectsViewer.showObjectById(result.type, result.id);
            });

            resultList.appendChild(item);
        });

        this.searchResults.appendChild(resultList);
    }
}
