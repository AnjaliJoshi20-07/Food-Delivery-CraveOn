# CraveOn

CraveOn is a food delivery web app built with plain HTML, CSS and JavaScript. Browse dishes, add them to a cart, place an order and watch a simple order tracker. No frameworks, no build step.

## Features

- Browse 15 sample dishes with price, category and delivery time
- Filter by category and search by dish name
- Slide-out cart with quantity controls, subtotal, delivery fee and total
- Free delivery on orders of ₹500 or more (otherwise ₹40)
- Cart saved in the browser, so it survives a page refresh
- Order tracker that moves through Order placed, Preparing, On the way and Delivered
- Responsive layout for phones and desktops, keyboard-friendly, respects reduced-motion settings

## Project structure

```
craveon/
├── index.html   # Page structure
├── style.css    # Styles and layout
├── app.js       # Menu data, cart logic and order tracking
└── README.md
```

## Getting started

1. Download or copy all three files into one folder.
2. Open `index.html` in any modern browser.

An internet connection is needed to load the Google Fonts (Bricolage Grotesque and Figtree). Without it, the app still works with fallback fonts.

Optional: to serve it locally, run `python -m http.server 8000` in the folder and visit `http://localhost:8000`.

## Customizing

- **Menu:** Edit the `DISHES` array at the top of `app.js`. Each dish has an `id`, `name`, `cat`, `price`, `emoji`, `time` and `bg` (card background color). Keep each `id` unique.
- **Delivery fee:** Change `DELIVERY_FEE` and `FREE_DELIVERY_ABOVE` in `app.js`.
- **Colors and fonts:** Change the variables in the `:root` block of `style.css`.

## How it works

- Cart items are stored as `{ id, qty }` pairs in `localStorage` under the key `craveon-cart`.
- Placing an order clears the cart and runs a timed tracker. It is a front-end demo only. No order is sent anywhere.

## Limitations

- No backend, user accounts, addresses or real payments
- Dish images are emoji placeholders
- Order tracking is simulated

## Ideas for next steps

- Restaurant pages and menus
- Login and signup
- Address and payment forms
- Order history
- Real dish photos
- A backend API (for example Node.js and a database)

## License

Free to use and modify for learning and personal projects.