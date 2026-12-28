# Peptides Skin preview
Next.js Pages Router storefront. Run npm ci, npm test and npm run build. Use npm start for a production build. Supply PS_SITE_PASSWORD in the server environment and use the HTTP Basic username preview. Access fails closed if the password is missing. No customer export belongs here.
 
For a fresh, empty Convex deployment, deploy the convex directory and run npm run seed once. The seed command appends public page snapshots only. Verify the deployment and empty pages table first. Set PS_PREVIEW_KEY to the same random secret in Convex and the server environment. Supply CONVEX_URL and PS_STAFF_CODE server-side. No server secrets should be NEXT_PUBLIC. Without CONVEX_URL, pages use a bundled snapshot and commerce endpoints are disabled.

All orders, shipping and accounts are previews. No payment or shipping gateway is connected. Do not enter real customer information. The encrypted directory, private editor and Windows file operations remain local only. Keep this build behind authentication with noindex and off the live domain.

The protected preview uses a claimed Convex development deployment with no scheduled cutoff. Keep test data separate from production and keep preview credentials private.
The linked GitHub main branch deploys this protected test site to peptidesskin-store.vercel.app. No live store domain is attached.

## Cloud administration
Use /admin?edit=product, /admin?edit=article, /admin?edit=collection, /admin?edit=page and /admin?edit=theme. Staff sessions and the outer preview password are both required. Changes go to Convex edits, uploaded images to storage. Restoring imported content resets content edits only. SEO overrides and stock are managed separately. The private Shopify customer archive remains offline. Email campaigns, checkout, payments, refunds and shipping remain simulations. No real messages or charges are sent. Keep the store in protected staging.
