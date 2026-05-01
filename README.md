# HLS Video Player POC - Quick Start Guide

## 🚀 Get Started in 3 Minutes

### Installation

```bash
cd /home/alok.shaw/Desktop/hls-video-player
npm install
npm run dev
```

The player opens at `http://localhost:5173`

---

## 📖 What You'll See

### Main Features

1. **Full-Featured Video Player**
   - Play/Pause with keyboard support (Space)
   - Seek bar with buffering indicator
   - Volume control and mute toggle
   - Playback speed (0.25x - 2x)
   - Fullscreen toggle (F key)

2. **Adaptive Bitrate Streaming**
   - Auto-detects available quality levels
   - Automatically switches quality based on network
   - Manual quality selection via menu
   - Bitrate display in kbps

3. **Sample Streams**
   - Big Buck Bunny (multi-bitrate)
   - Tears of Steel (high quality)
   - Cosmos (multiple qualities)

4. **Analytics Dashboard**
   - Total playback time
   - Buffering events and duration
   - Quality switches
   - Error tracking

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` | Play/Pause |
| `F` | Fullscreen |
| `M` | Mute/Unmute |
| `→` | +5 seconds |
| `←` | -5 seconds |
| `↑` | Volume +10% |
| `↓` | Volume -10% |
| `0-9` | Jump to 0-90% |
| `<` / `,` | Slower |
| `>` / `.` | Faster |

---

## 💻 Code Structure

```
src/
├── core/PlayerCore.js           # HLS.js wrapper
├── hooks/useHLSPlayer.js        # State management hook
├── components/
│   ├── player/PlayerContainer.jsx  # Main player
│   └── controls/                   # UI components
├── App.jsx                      # Demo page
└── index.css                    # Global styles
```

---

## 🔧 Using the Player in Your App

```jsx
import { PlayerContainer } from './components/player/PlayerContainer';
import { useRef } from 'react';

export default function MyApp() {
  const playerRef = useRef(null);

  return (
    <>
      <PlayerContainer
        ref={playerRef}
        streamUrl="https://example.com/stream.m3u8"
        onReady={() => console.log('Ready!')}
      />

      <button onClick={() => playerRef.current?.play()}>
        Play
      </button>
    </>
  );
}
```

---

## 📡 Testing with Your Own Streams

Edit `src/App.jsx` and add your HLS stream URL:

```jsx
const SAMPLE_STREAMS = [
  {
    id: 'my-stream',
    name: 'My Stream',
    url: 'https://your-domain.com/stream.m3u8',
    description: 'Your test stream',
  },
  // ... other streams
];
```

**Requirements:**
- Valid HLS .m3u8 manifest
- CORS enabled on server
- Multi-bitrate stream for full ABR demo

---

## 🎬 Live Streaming

For live streams, HLS.js automatically handles:
- Sliding window buffer
- Live edge detection
- DVR capability (if manifest supports it)
- Latency optimization

---

## 📊 Analytics

Access playback metrics:

```javascript
const analytics = playerRef.current.getAnalytics();

console.log({
  totalPlayTime: analytics.totalPlayedTime,
  bufferingEvents: analytics.buffering.count,
  bufferingTime: analytics.buffering.totalTime,
  qualitySwitches: analytics.bitrateHistory.length,
  errors: analytics.errors.length,
});
```

---

## 🐛 Debugging

Enable HLS.js debug logging:

1. In `src/core/PlayerCore.js`, change:
```javascript
debug: false,  // Change to: true
```

2. Open browser DevTools (F12)
3. Check Console tab for HLS.js logs

---

## 🌍 Deployment

### Build for Production

```bash
npm run build
```

Output: `dist/` folder (ready to deploy)

### Deploy to Vercel (Recommended)

```bash
npm install -g vercel
vercel
```

### Deploy to Netlify

```bash
npm run build
# Drop dist/ folder on Netlify
```

---

## 🔗 Test URLs (Public HLS Streams)

If you want to test with different streams:

```javascript
// Big Buck Bunny (recommended)
https://commondatastorage.googleapis.com/gtv-videos-library/sample/bunny.m3u8

// Tears of Steel
https://media.axprod.net/TestMediaRep/Manifest/ToS-4k.m3u8

// Test stream with multiple bitrates
https://test-streams.mux.dev/x36xhzz/x3iqvq.m3u8
```

---

## 🚨 Common Issues

### "HLS is not supported"
- Use a modern browser (Chrome, Firefox, Safari, Edge)
- Check if HLS.js loaded correctly

### "CORS error"
- Your HLS server needs CORS headers
- Contact your streaming provider

### "Black video / No playback"
- Check stream URL is valid .m3u8
- Verify stream is multi-bitrate
- Check browser console for errors

### "Quality not switching"
- Wait a few seconds for network detection
- Try selecting quality manually from menu
- Check if stream has multiple bitrates

---

## 📚 Learn More

- **HLS.js Docs**: https://github.com/video-dev/hls.js/wiki
- **Architecture**: See `ARCHITECTURE.md`
- **API Reference**: See `ARCHITECTURE.md` → API Reference section

---

## ✨ Key Technologies

- **React 18** - UI framework
- **HLS.js** - HLS streaming
- **Vite** - Build tool
- **HTML5 Video** - Media playback

---

## 🎯 Next Steps

1. ✅ Run the player locally
2. ✅ Test with sample streams
3. ✅ Try all keyboard shortcuts
4. ✅ Change quality manually
5. ✅ Check analytics dashboard
6. ✅ Integrate into your app

---

## 💡 Pro Tips

- **Best Experience**: Use 720p or 1080p quality stream
- **Test Throttling**: Use Chrome DevTools → Network → Slow 3G
- **Mobile Testing**: Player is fully responsive
- **Dark Mode**: Already styled for dark environments

---

## 🎓 What This Demonstrates

This is a **production-grade** player POC that shows:

✅ Advanced React patterns  
✅ Video streaming architecture  
✅ Error handling and recovery  
✅ Performance optimization  
✅ Professional UI/UX  
✅ Accessibility standards  

**Perfect for portfolio and interviews!**

---

Enjoy building with the HLS Video Player! 🎬
