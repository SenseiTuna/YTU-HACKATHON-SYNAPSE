# Vitruvian

Vitruvian is a Turkish and English anatomy and disease atlas developed by Synapse for the YTU Startup House & Meta Student Hackathon. It combines an interactive hologram, 35 disease models, clinical explanations, telemetry, and a Meta Llama–powered assistant.

[Open the English atlas](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/en/#atlas) · [Open telemetry](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/en/#telemetri) · [Turkish documentation](README.md)

## Using Vitruvian

- Search for an organ, anatomical structure, or disease. Select a result to open it in the same atlas. Use the language toggle to keep the current view while switching languages.
- Open **Health Assistant** to ask about a condition. When the answer is ready, a matching disease can open in the hologram with its animation. Source links appear alongside answers.
- Ask about an organ, a Latin anatomical name, or a mechanism such as alveolar gas exchange or glomerular filtration. The assistant retrieves related atlas information and sources.
- The assistant lists links actually cited in the answer under **Cited sources** and supplemental links under **Further reading**. A topic change clears the previous disease from the answer context.
- With the Parkinson’s, aortic stenosis, or asthma 3D model open, ask the assistant to “Zoom in a bit,” “Pause the animation,” or “Compare the healthy and diseased models.” The current scene stays open and the chat reports the result.
- Choose Plain, Standard, or Academic in the **Explanation level** menu. Save a default for new conversations in your profile or use the browser preference as a guest.
- For the live demo, download the [synthetic measurements](public/demo-olcumleri.json), enable automatic explanation in **Import data**, and upload the file. The ten timestamped pulse and SpO₂ readings bring the heart into focus after the explanation. Select **Lungs** in the explanation to view oxygenation.
- Use **Import data** to open a timestamped CSV or JSON file, an Apple Health XML export, or a TCX file containing timed heart-rate samples. If you opt in, Cloudflare receives the measurement summary and Vitruvian highlights the relevant organ. Raw files stay in the browser.
- Use **Stop response** to return to your draft, or **New chat** to reset the current conversation, including as a guest. Turning measurement sharing off excludes earlier measurement questions and answers from new requests.
- With chat saving enabled, use **Chat history** to resume, rename, or delete a conversation. Older individual records remain under **Legacy chat records**. Apply the [chat session migration](supabase/migrations/20261205120000_create_chat_sessions.sql) after the existing account migrations.
- Sign in to save favorites and optionally save new chats to your account. **My profile → Membership** shows your membership status. Vitruvian is currently free to use.

## Build and deploy

Use Node.js 22.12 or later.

```sh
npm ci
npm test
npm run build:site
npm run preview
```

The Turkish release is in `dist/` and the English release is in `dist/en/`. Set the public deployment variables in [.env.example](.env.example) before building. Apply the Supabase migrations in order for account features. The [membership migration](supabase/migrations/20261205110000_create_memberships.sql) creates membership and entitlement tables. Users can read their own rows. The database retains control over grant creation. See the [deployment guide](README.md#yayım) for GitHub Pages and Cloudflare Workers.

The English text catalog lives in [localization/en.json](localization/en.json). Run `node --experimental-strip-types scripts/localization-keys.ts` to list translation candidates when adding product copy.
