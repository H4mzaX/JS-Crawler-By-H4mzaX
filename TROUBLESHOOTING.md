# H4mzaX Troubleshooting Guide

## "A listener indicated an asynchronous response" Error

This error has been fixed in the latest update. Here's what was done and how to resolve it:

### What Was Fixed

1. **Background Script Message Handling**: Fixed the main message listener to only return `true` for messages that actually need asynchronous responses (`FETCH_SCRIPTS`)

2. **Offscreen Script**: Fixed the offscreen worker to only return `true` for `scanContent` messages

3. **Proper Response Handling**: All message handlers now properly call `sendResponse()` for every message type

### Steps to Resolve

1. **Reload the Extension**:
   - Open Chrome/Edge: `chrome://extensions/`
   - Find "H4mzaX" extension
   - Click the refresh/reload icon 🔄

2. **Clear Extension Data**:
   - Right-click extension icon → "Remove from Chrome/Edge"
   - Reinstall by loading the updated extension folder

3. **Verify Fix**:
   - Open browser DevTools (F12)
   - Go to Console tab
   - Copy and paste the contents of `debug_extension.js` into console
   - Run the debug tests to verify message passing works

### Debug Script Usage

```javascript
// In browser console, run:
window.h4mzaDebug.runDebugTests();
```

This will test:
- ✅ Extension API availability
- ✅ Storage access
- ✅ Message passing
- ✅ Runtime error checking

### What Changed in Code

**Before (Problematic)**:
```javascript
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // ... handle messages
  return true; // Always returned true!
});
```

**After (Fixed)**:
```javascript
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // ... handle messages
  sendResponse({ status: "ok" }); // Always call sendResponse
  return request.type === "FETCH_SCRIPTS"; // Only return true when needed
});
```

### Common Issues

1. **"Extension context invalidated"**: Reload the extension
2. **"No response received"**: Check that all message handlers call `sendResponse()`
3. **"Message channel closed"**: Ensure listeners don't return `true` unnecessarily

### Testing the Extension

After applying the fixes:

1. **Enable Extension**: Toggle should work without errors
2. **Start Scan**: Should inject overlay without message errors
3. **Force Rescan**: Should work from popup
4. **View Findings**: Overlay should display properly

### Files Modified

- `src/background.js` - Main message handler
- `src/offscreen/offscreen.js` - Offscreen worker message handler  
- `src/popup/popup.js` - Popup message handling
- `src/overlay/overlay-modern.css` - Updated CSS reference

All message handlers now follow Chrome extension best practices for async responses.

## Still Having Issues?

If you continue seeing the async response error:

1. Check browser console for specific error messages
2. Run the debug script to identify which message is failing
3. Ensure you've reloaded the extension after making changes
4. Try testing on a simple webpage first (not chrome:// URLs)

The extension should now work smoothly without any message channel errors!