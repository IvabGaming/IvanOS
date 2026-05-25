// .main.js (Shared Frontend Script with Sidebar & Navigation Utilities)
const { ipcRenderer } = require('electron');
const path = require('path');

// Extract the root folder from the active window location URL dynamically
const currentDir = typeof __dirname !== 'undefined' ? __dirname : window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/'));
const projectPath = currentDir.startsWith('/') && process.platform === 'win32' ? currentDir.slice(1) : currentDir;

// ==================================================================
// GLOBAL FUNCTIONS (Available via inline HTML click handlers)
// ==================================================================

// 1. Core Redirect Chains
function boot() {
    window.location.href = '.main.html';
}

function openWeb() {
    window.location.href = '.web.html';
}

// 2. Trigger your Backend main.js to compile the hidden .web.ixe binary file
function render() {
    try {
        console.log("Sending compile command to backend for hidden .web.ixe file...");
        ipcRenderer.send('compile-ixe-file');
    } catch (error) {
        console.error('Trigger Error:', error);
    }
}

// 3. Toggle Sidebar Visual Display State
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    
    if (sidebar) {
        // Toggle the visual class list on the layout
        sidebar.classList.toggle('collapsed');
        if (mainContent) {
            mainContent.classList.toggle('expanded');
        }
        console.log('[UI Sync] Sidebar display state toggled.');
    } else {
        console.warn('[UI Warning] #sidebar element not found on this view.');
    }
}

// 4. View Page Navigator Utility
// Inside your hidden .main.js file, update the navigate function:
function navigate(url) {
    // 1. Look for your preview iframe container on the active view
    const previewIframe = document.getElementById('preview');
    
    if (previewIframe) {
        let targetUrl = url.trim();
        
        // 2. Format check: If it doesn't start with http/https, prepend it
        if (!/^https?:\/\//i.test(targetUrl)) {
            targetUrl = 'https://' + targetUrl;
        }
        
        console.log(`[Browser Engine] Routing iframe view to: ${targetUrl}`);
        
        // 3. Update the iframe source to navigate to the website
        previewIframe.src = targetUrl;
    } else {
        console.warn('[Browser Error] #preview iframe not found on this view.');
    }
}



// ==================================================================
// AUTOMATED HOOKS ENGINE (Fires automatically on every file load)
// ==================================================================
window.addEventListener('DOMContentLoaded', () => {
    const currentFile = window.location.pathname.split('/').pop();
    const electronFs = require('fs');
    const electronPath = require('path');

    // Route A: Handle your 7.5s transition on .index.html
    if (currentFile === '.index.html') {
        setTimeout(boot, 7500);
        return;
    }

    // Route B: Handle the iframe loading system automatically on .web.html
    const previewIframe = document.getElementById('preview');
    if (previewIframe) {
        try {
            const targetFilePath = electronPath.join(projectPath, '.tmp', 'modified.html');

            if (electronFs.existsSync(targetFilePath)) {
                previewIframe.src = `file://${targetFilePath}`;
                console.log(`[Iframe Sync] Render targeted absolute file: file://${targetFilePath}`);
            } else {
                // Inline compilation fallback frame if user arrives before compiling
                previewIframe.srcdoc = `
                    <body style="background: #1e1e1e; color: #fff; font-family: sans-serif; text-align: center; padding: 40px;">
                        <h3 style="color: #ffaa00;">⚠️ Compiled Output Not Found</h3>
                        <p style="color: #aaa; font-size: 14px;">The hidden .web.ixe file has not been processed yet.</p>
                        <button id="inlineRender" style="background: #007acc; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer; font-size: 14px; margin-top: 10px;">
                            Compile .web.ixe Now
                        </button>
                        <script>
                            document.getElementById('inlineRender').addEventListener('click', () => {
                                window.parent.render();
                                setTimeout(() => { window.location.reload(); }, 1200);
                            });
                        </script>
                    </body>
                `;
            }
        } catch (error) {
            console.error('Iframe Sync Engine Error:', error);
        }
    }

    // ==================================================================
    // BACKEND CALLBACK ROUTER
    // ==================================================================
    ipcRenderer.removeAllListeners('compile-finished');
    ipcRenderer.on('compile-finished', (event, response) => {
        if (response.success) {
            alert('Success! Decoded your hidden .web.ixe and generated your preview file.');
            if (previewIframe) {
                window.location.reload(); // Instantly update view
            }
        } else {
            alert('Compilation Failed: ' + response.error);
        }
    });
});
