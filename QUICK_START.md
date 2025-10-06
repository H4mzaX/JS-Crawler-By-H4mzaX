# H4mzaX - Quick Start Guide

## 🚀 Loading the Extension

### Chrome/Chromium:
1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the folder: `/Users/ameer/Downloads/JSRecon-Buddy-Advanced`
5. The extension should load successfully with the "H4mzaX" icon

### Firefox:
1. Open Firefox and navigate to `about:debugging`
2. Click "This Firefox"
3. Click "Load Temporary Add-on"
4. Select the `manifest.json` file in `/Users/ameer/Downloads/JSRecon-Buddy-Advanced/`

## ✅ Extension Components

The extension includes all required files:

### Core Files:
- ✅ `manifest.json` - Extension manifest
- ✅ `src/icons/` - All required icons (16px, 48px, 128px)
- ✅ `src/background/background.js` - Service worker
- ✅ `src/content/content.js` - Content script
- ✅ `src/popup/` - Popup interface (HTML, CSS, JS)
- ✅ `src/options/` - Options page (HTML, CSS, JS)
- ✅ `src/offscreen/` - Offscreen processing (HTML, JS)

### Advanced Components:
- ✅ `src/engines/` - Advanced crawling engines
- ✅ `src/parsers/` - AST analyzer
- ✅ `src/utils/` - Enhanced detection rules
- ✅ `src/overlay/` - Advanced overlay system
- ✅ `src/visualizer/` - Visualization engine
- ✅ `src/monitors/` - Monitoring systems

## 🧪 Testing the Extension

### Basic Functionality:
1. **Icon Test**: Extension icon should appear in browser toolbar
2. **Popup Test**: Click the icon to open the popup interface - shows passive scan results
3. **Options Test**: Right-click icon → Options to open settings page
4. **Passive Scanning**: Navigate to any website (extension automatically scans in background)

### Key Features:
1. **Passive Scanning**: Automatically scans pages for secrets when you browse
2. **Domain-Focused**: Only analyzes JavaScript from the same domain (no external CDNs)
3. **Overlay**: Click "Open Overlay" in popup to view detailed results
4. **Real-time Results**: Popup shows findings immediately with badge count
5. **Toggle Scanning**: Use the toggle switch in popup to enable/disable scanning

## 🔧 Key Features to Test

### Scanning Capabilities:
- [ ] Secret detection
- [ ] Framework identification  
- [ ] AST analysis
- [ ] Dependency mapping
- [ ] Performance analysis

### UI Components:
- [ ] Popup interface
- [ ] Advanced overlay
- [ ] Options page
- [ ] Status indicators

### Performance Features:
- [ ] Intelligent caching
- [ ] Offscreen processing
- [ ] Memory optimization
- [ ] Real-time monitoring

## 🐛 Troubleshooting

### Common Issues:
1. **Extension won't load**: Check that all files are present and manifest.json is valid
2. **Icons missing**: Ensure all icon files exist in `src/icons/`
3. **Blank green screen**: Fixed by using non-module popup script (popup-simple.js)
4. **Popup not working**: Check browser console for JavaScript errors
5. **No scan results**: Make sure you're on an HTTP/HTTPS website (not chrome:// pages)

### Debug Tools:
- Browser Developer Tools → Extensions
- Background Script Console
- Popup Inspector (right-click popup)
- Options Page Inspector

## 📝 Development Notes

### File Structure:
```
JSRecon-Buddy-Advanced/
├── manifest.json
├── README.md
├── QUICK_START.md
└── src/
    ├── background/
    ├── content/
    ├── engines/
    ├── icons/
    ├── monitors/
    ├── offscreen/
    ├── options/
    ├── overlay/
    ├── parsers/
    ├── popup/
    ├── utils/
    └── visualizer/
```

### Performance:
- Uses offscreen document for CPU-intensive tasks
- Intelligent caching with automatic cleanup
- Resource management and memory optimization
- Real-time performance monitoring

### Architecture:
- Manifest V3 compliant
- Modern ES6+ modules
- Service worker background processing
- Advanced AST parsing and analysis

## 🎯 Next Steps

1. Load the extension in your browser
2. Test basic functionality on a website
3. Try the advanced scanning features
4. Explore the settings and customization options
5. Use the overlay for real-time analysis

The extension is now complete and ready for professional JavaScript reconnaissance and analysis!