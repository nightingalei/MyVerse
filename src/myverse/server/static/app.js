// app.js - Main application logic for MyVerse IR Viewer

class IRViewer {
    constructor() {
        this.data = null;
        this.objectsViewer = null;
        this.search = null;
        this.objectsContainer = document.getElementById('objects-view');
        this.init();
    }

    async init() {
        try {
            await this.loadIR();
            this.render();
        } catch (error) {
            this.showError(error);
        }
    }

    async loadIR() {
        const response = await fetch('/api/ir');
        if (!response.ok) {
            throw new Error(`Failed to load IR: ${response.status}`);
        }
        this.data = await response.json();
    }

    render() {
        this.renderObjectsView();
        this.initSearch();
    }

    renderObjectsView() {
        this.objectsViewer = new ObjectsViewer(this.data);
        this.objectsViewer.render(this.objectsContainer);
    }

    initSearch() {
        this.search = new IRSearch(this);
        this.search.init(this.objectsContainer);
    }

    showError(error) {
        const errorMsg = `Failed to load IR: ${error.message}`;
        this.objectsContainer.textContent = errorMsg;
    }
}

// Initialize the viewer when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new IRViewer();
});
