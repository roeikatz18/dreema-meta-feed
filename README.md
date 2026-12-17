# Dreema ads catalog feed
Framed product images and a Meta catalog feed for Dreema's retargeting ads, rebuilt every 6 hours from the public dreema.co.il storefront.

- Feed: https://roeikatz18.github.io/dreema-meta-feed/feed.csv
- Promo name on the frame: `config.json` (`promoSmall`, `promoBig`). Edit and run the workflow to re-render.
- Short description line per product: `labels.json` (Shopify product id -> [description, model]). A new product is left out of the feed until it has a line here.
