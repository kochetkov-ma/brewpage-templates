# BrewPage templates

Single-file HTML pages for [BrewPage](https://brewpage.app): games, forms, polls and planners that save what visitors enter.

**Live gallery: <https://brewpage.app/templates>**

Each template is one file, `templates/<name>/index.html`. Some also have server code in `lambda.js` beside it.
Saving works only on a page published on BrewPage.

<!-- gen:gallery -->
<!-- /gen:gallery -->

## Templates

<!-- gen:groups -->
<!-- /gen:groups -->

## Run the tests

You need the Node version named in [.node-version](.node-version).

```bash
npm ci && npx playwright install chromium
npm test
```

One template only: `npm test -- poll`.

## Licence

[PolyForm Shield 1.0.0](LICENSE), plus a permission in [NOTICE](NOTICE): you may publish a page made from a template, also commercially.
