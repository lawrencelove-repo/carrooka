# Carrooka Scorekeeper

A two-player React scorekeeper for tabletop Carrooka snooker, adapted from [Lawrence Love’s CodePen](https://codepen.io/lawrencelove/pen/zYyZaVO). A frame and its undo/redo history are saved in the current browser.

## Scoring

- Start with 15 reds. Record multiple reds from a single shot together.
- Alternate red with a nominated colour. Respot the colour even after the final red, then clear the colours from yellow to black.
- A foul ends the turn, scores zero, and grants the incoming player one bonus shot. Reds removed on the foul stay off the board.
- A legal miss with a bonus keeps the shooter and target. If a colour was nominated, select it when recording the miss.
- Finish after the final black. Equal scores are shown as a draw. The points-left display is the maximum available from the current shot onward.
- The app tracks scores and shot order. Resolve physical positioning, free-counter substitutions and other table rulings with your rulebook.

See the [maker’s official how-to films](https://carrooka.com/films) and the [licensed maker’s written guide](https://www.carrookaboards.com/blogs/blog/how-to-play-carrooka-a-beginners-guide).

## Development and deployment

Use Node.js 22.12 or newer.

```sh
npm ci
npm test
npm run dev
```

`npm run build` creates the static site in `dist/`. The Wrangler config targets the Cloudflare Worker named `carooka`. With Wrangler authenticated for the intended account, use `npm run deploy`. For Workers Builds, use `npm run build` as the build command and `npx wrangler deploy` as the deploy command.
