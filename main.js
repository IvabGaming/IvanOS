const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

app.whenReady().then(() => {
  // main.js - Update your BrowserWindow setup block to match this exactly:
const win = new BrowserWindow({
  width: 1200,
  height: 800,
  webPreferences: {
    nodeIntegration: true,     // Unlocks Node features for your pages
    contextIsolation: false,   // Keeps scripting simple for local files
    webviewTag: true,
    
    // 🛠️ ADD THESE TWO LINES TO FIX THE IFRAME:
    webSecurity: false,        // Allows your iframe to read local files from your USB drive (.tmp)
    nodeIntegrationInSubFrames: true // Ensures iframes don't crash on internal script tags
  }
});


  // Start by loading your primary unhidden landing page
  win.loadFile(path.join(__dirname, 'index.html'));
  // Inside main.js
    win.loadFile(path.join(__dirname, 'index.html'));

    // 🛠️ ADD THIS LINE TEMPORARILY:
    win.webContents.openDevTools(); 

});

// BACKGROUND BINARY FILE COMPILER
// This listens for messages sent from your HTML pages via the .main.js file

ipcMain.on('compile-ixe-file', (event) => {
  try {
    // 🛠️ Force path resolution to look strictly for 'web.ixe' at the root of your app folder
    const ixePath = path.join(__dirname, '.web.ixe');
    console.log(`[Backend File Sync] Looking for target file at: ${ixePath}`);

    if (!fs.existsSync(ixePath)) {
      event.reply('compile-finished', { success: false, error: `web.ixe not found at ${ixePath}` });
      return;
    }

    // Read your IvanOS Executable as raw bytes to safely protect null-bytes
    let ixeBuffer = fs.readFileSync(ixePath);

    // Your exact IvanOS Header Hex structure
    const magicBytes = Buffer.from([
      0x49, 0x76, 0x61, 0x6E, 0x4F, 0x53, 0x20, 0x45, 
      0x78, 0x65, 0x63, 0x75, 0x74, 0x61, 0x62, 0x6C, 
      0x65, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 
      0x00, 0x00, 0x00, 0x00
    ]);

    // Strip the binary header bytes to cleanly isolate the inner HTML text
    let htmlBuffer = ixeBuffer.subarray(0, magicBytes.length).equals(magicBytes)
      ? ixeBuffer.subarray(magicBytes.length)
      : ixeBuffer;

    let cleanHtmlText = htmlBuffer.toString('utf-8');

    // Inject your custom Magic Number identifier comment at the top
    let finalHtml = "<!-- MAGIC_NUMBER_9999_AUTHENTICATED -->\n" + cleanHtmlText;

    // Ensure the hidden temporary workspace directory (.tmp) is alive
    const tmpDir = path.join(__dirname, '.tmp');
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }

    // Save the usable HTML directly into your hidden temporary folder
    fs.writeFileSync(path.join(tmpDir, 'modified.html'), finalHtml, 'utf-8');
    
    // Tell the frontend page that the compilation is complete
    event.reply('compile-finished', { success: true });

  } catch (error) {
    event.reply('compile-finished', { success: false, error: error.message });
  }
});

