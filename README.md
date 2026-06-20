# 🖼️ CAPTCHA Image Generator

Generate custom **reCAPTCHA-style images** with your own photos and text. Built with vanilla HTML, CSS, and JavaScript — no frameworks, no dependencies (except `html2canvas` for export).

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)

---

## ✨ Features

### 📸 Image Upload
- **Drag & Drop** — Drag an image directly onto the upload zone
- **Click to Browse** — Click the upload area to select a file
- **Paste from Clipboard** — Use `Ctrl+V` to paste an image from clipboard
- **Image Preview** — See a preview of your uploaded image with a remove button

### ✂️ Image Cropping
- **Interactive Crop Modal** — After uploading, a crop modal opens automatically
- **Aspect Ratio Locked** — Crop box always matches the selected grid aspect ratio
- **Drag to Move** — Click and drag inside the crop box to reposition
- **Resize from Corners** — Drag any corner handle to resize while maintaining ratio
- **Rule of Thirds Grid** — Visual guide lines for better composition
- **Re-crop on Ratio Change** — Changing aspect ratio re-opens the crop modal

### 🔲 Grid Settings
- **Grid Size** — Choose between 3×3, 4×4, or 5×5 grid layouts
- **Grid Gap** — Adjust spacing between tiles (0px – 6px)
- **Clickable Tiles** — Click tiles to toggle selection (blue overlay + checkmark)
- **Selection Animation** — Smooth scale animation on tile click

### 📐 Aspect Ratio
- **8 Preset Ratios** — 1:1, 4:3, 3:2, 16:9, 3:4, 2:3, 9:16, 4:5
- **Landscape & Portrait** — Full support for both orientations
- **Smooth Transition** — Animated ratio changes with CSS transitions
- **Cover-fit Image** — Image always fills the grid without distortion

### 🎨 Style Customization
- **Header Color** — Pick any color for the captcha header bar (color picker + hex input)
- **Button Text** — Customize the verify button text
- **Thumbnail Position** — Show thumbnail on Right, Left, or hide it completely (None)
- **Adaptive Thumbnail** — Thumbnail automatically matches the cropped image's aspect ratio

### 💾 Export
- **Save as PNG** — High-quality lossless export (3× resolution)
- **Save as JPG** — Compressed export at 95% quality
- **Keyboard Shortcut** — `Ctrl+S` to quick-save as PNG
- **Timestamped Filenames** — Files auto-named with date/time

### 🌙 Theme
- **Dark Mode** (default) — Sleek dark theme with glassmorphism
- **Light Mode** — Clean light theme
- **Persistent** — Theme preference saved to localStorage

### ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+S` | Save as PNG |
| `Ctrl+R` | Reset tile selections |
| `Ctrl+V` | Paste image from clipboard |
| `Escape` | Close crop modal |

---

## 🚀 Getting Started

### Prerequisites
- A modern web browser (Chrome, Firefox, Edge, Safari)
- No build tools or Node.js required

### Run Locally

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/captcha-image-generator.git
   cd captcha-image-generator
   ```

2. **Open directly in browser**
   ```
   Just open index.html in your browser
   ```

   **Or use a local server** (recommended for full features):
   ```bash
   npx http-server . -p 8080 -o
   ```

3. **Visit** `http://127.0.0.1:8080`

---

## 📁 Project Structure

```
captcha/
├── index.html      # Main HTML structure
├── style.css       # All styles (dark/light themes, glassmorphism, responsive)
├── script.js       # Application logic (upload, crop, grid, export)
└── README.md       # This file
```

---

## 🛠️ Tech Stack

| Technology | Purpose |
|------------|---------|
| **HTML5** | Semantic structure, canvas API for cropping |
| **CSS3** | Custom properties, glassmorphism, CSS Grid, transitions, animations |
| **Vanilla JavaScript** | IIFE module, state management, DOM manipulation, canvas cropping |
| **[html2canvas](https://html2canvas.hertzen.com/)** | Client-side screenshot/export (loaded via CDN) |
| **[Google Fonts](https://fonts.google.com/)** | Inter + Roboto typefaces |

---

## 📖 How to Use

1. **Upload an Image** — Drag, click, or paste an image
2. **Crop the Image** — Position the crop box in the modal, then click "Apply Crop"
3. **Choose Grid Size** — Select 3×3, 4×4, or 5×5
4. **Set Aspect Ratio** — Pick from 8 presets (1:1, 4:3, 16:9, etc.)
5. **Customize Text** — Edit header text, main text, sub text, and button text
6. **Style It** — Change header color, thumbnail position
7. **Click Tiles** — Select tiles to simulate CAPTCHA interaction
8. **Export** — Save as PNG or JPG

---

## 🎯 Use Cases

- 📱 **Social Media Content** — Create meme-style CAPTCHA images
- 🎓 **Educational** — Demonstrate how CAPTCHAs work
- 🎨 **Design Mockups** — Generate CAPTCHA UI mockups for presentations
- 🤣 **Fun & Creative** — Make custom CAPTCHAs with your own photos and text

---

## 📱 Responsive Design

The app is fully responsive with breakpoints at:
- **> 900px** — Side-by-side layout (controls + preview)
- **600px – 900px** — Stacked layout with wrapped controls
- **< 600px** — Full mobile layout with single-column controls

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

## 🙏 Acknowledgments

- [Google reCAPTCHA](https://www.google.com/recaptcha/) — UI inspiration
- [html2canvas](https://html2canvas.hertzen.com/) — Client-side rendering
- [Lucide Icons](https://lucide.dev/) — SVG icon paths

---

<p align="center">
  Made with ❤️ using vanilla HTML, CSS, and JavaScript
</p>
