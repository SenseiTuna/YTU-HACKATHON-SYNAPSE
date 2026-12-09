# Vitruvian

[Open Vitruvian](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/en/) · [Live atlas](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/en/#atlas) · [Telemetry](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/en/#telemetri) · [Türkçe](README.md)

Vitruvian is an interactive anatomy and disease atlas built by Synapse for the YTU Startup House & Meta Student Hackathon. This development branch covers 40 organs, tissues and regions and 81 clinical cases across 16 anatomical systems and four clinical fields. There are 35 animated disease models. The other 46 cases open with the corresponding anatomy and clinical reading. The atlas, measurement viewer and Meta Llama–powered health assistant are available in Turkish and English. [Production order for the new models](ATLAS-KAPSAMI/URETIM-SIRASI.txt)

## Explore

- Select an organ in the hologram to see its function, anatomy, and related conditions. Drag to rotate, scroll to zoom, and pan vertically when zoomed in.
- Use **Search the atlas** to find an organ, disease, or structure. Try **Valva aortae**, **alveolar gas exchange**, or **glomerular filtration**.
- Open a case to see the relevant organ or its available animation. Read about causes, mechanisms, symptoms, diagnosis and complications, with links to clinical sources.

## Ask and save

Ask **“What does the aortic valve do?”** or **“Why does the valve open less in aortic stenosis? Show the valve cross-section.”** The assistant uses the atlas, separates citations from further reading, and opens the relevant 3D view. The Parkinson’s disease, aortic stenosis, and asthma scenes support chat commands for zooming, pausing, and comparing healthy and affected anatomy.

Select **New chat** to start a separate conversation. Sign in and enable **Save new chats to my account** to keep completed answers in their conversation. Use **Chat history** to resume, rename, or delete a conversation. Atlas favorites are in your profile.

## Try the measurement demo

Download the [synthetic measurement file](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/demo-olcumleri.json). Open **Telemetry → Import data**, upload the file, and request an explanation. The hologram focuses on the heart when the answer is ready. Select **Lungs** in the explanation to view oxygenation.

Vitruvian supports CSV, JSON, Apple Health XML, and Garmin TCX with timed heart-rate samples. The browser processes the raw file. With permission, the assistant receives the measurement type, sample count, range, and average. Conversations that use a measurement summary are excluded from saved chat history.

## Develop

Use Node.js **22.12 or later**.

```sh
npm ci
npm run dev
npm test
npm run build:site
```

The Turkish build is in `dist/` and the English build is in `dist/en/`. See the [deployment guide](README.md#yayın), [environment variables](.env.example), and [Supabase migrations](supabase/migrations).

Vitruvian visualizes anatomy and disease mechanisms. Its models and explanations are for learning. Clinical diagnosis and decisions require professional evaluation.
