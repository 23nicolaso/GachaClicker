# Cookie Clicker Gacha

A fun and addictive idle game that combines the classic Cookie Clicker mechanics with gacha-style character collection.

## 🎮 Play the Game

[Play Cookie Clicker Gacha](https://23nicolaso.github.io/GachaClicker/)

## 🚀 Features

- Click to earn cookies
- Collect unique cookie-producing cards through a gacha system
- Cards provide special bonuses and abilities
- Get mythical cookies from quests and prestiging
- Roll for rare, epic, legendary and mythical cards using mythical rolls
- Build the best deck: cards that touch in the Great Window bond when they sit side by side
- 66 cards that are all panes of one stained-glass window
- Works with mouse, touch and keyboard

## 🎨 Card art

Every card is cut from one 11 x 6 stained-glass window. `cookie-clicker/art/window.json` says which painting goes in which pane, and the same file decides which cards bond in the game. After changing it or adding a painting to `src/assets`, run this from `cookie-clicker`:

```
pip install opencv-python-headless numpy scipy
python3 art/build_window.py
```

Card stats and text live in `src/game/cards.ts`. Run `npm test` to check the rules.

## 🛠️ Technologies Used

- React
- TypeScript
- Vite

## 🏗️ Local Development

To set up the project locally:

1. Clone the repository:
   ```
   git clone https://github.com/23nicolaso/cookie-clicker-gacha.git
   ```

2. Navigate to the project directory:
   ```
   cd cookie-clicker-gacha
   ```

3. Install dependencies:
   ```
   npm install
   ```

4. Start the development server:
   ```
   npm run dev
   ```

5. Open [http://localhost:5173](http://localhost:5173) to view it in the browser.

## 🚀 Deployment

This project is set up to deploy to GitHub Pages. To deploy:

1. Ensure your changes are committed and pushed to the main branch.
2. Run:
   ```
   npm run deploy
   ```

This will build the project and push it to the `gh-pages` branch, which is set up to serve the website.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to check [issues page](https://github.com/23nicolaso/cookie-clicker-gacha/issues).

## 📝 License

This project is [MIT](https://choosealicense.com/licenses/mit/) licensed.

## 👏 Acknowledgements

- Inspired by the original [Cookie Clicker](https://orteil.dashnet.org/cookieclicker/) by Orteil
- Generated Card Art with [Perchance](https://perchance.org/ai-pixel-art-generator)
- [React](https://reactjs.org/)
- [Vite](https://vitejs.dev/)
- [GitHub Pages](https://pages.github.com/)
