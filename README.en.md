# Vitruvian

[Task board](ATLAS-KAPSAMI/GOREVLER.md) · [Model licensing](ATLAS-KAPSAMI/LISANSLAR.md) · [First six model checks](ATLAS-KAPSAMI/denetim/ILK-ALTI.md) · [Six more models and checks](ATLAS-KAPSAMI/denetim/IKINCI-GRUP.md) · [Models 13–18](ATLAS-KAPSAMI/denetim/UCUNCU-GRUP.md) · [Models 19–24](ATLAS-KAPSAMI/denetim/DORDUNCU-GRUP.md) · [Adipose tissue and energy balance](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/?v=fe7376a#atlas/organ/adipose/obesity) · [Hashimoto’s disease](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/?v=1d983d5#atlas/organ/thyroid/hashimoto-hypothyroidism) · [Vitamin B12 absorption and megaloblastic anaemia](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/?v=c159a1a#atlas/organ/bone-marrow/b12-deficiency-anemia)

[Explore the 113-model anatomy preview](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/?v=atlas113#atlas) · [M73–M78 · Six new models](ATLAS-KAPSAMI/denetim/M73-M78.md) · [M67–M72](ATLAS-KAPSAMI/denetim/M67-M72.md) · [M61–M66](ATLAS-KAPSAMI/denetim/M61-M66.md) · [M55–M60](ATLAS-KAPSAMI/denetim/M55-M60.md) · [M49–M54](ATLAS-KAPSAMI/denetim/M49-M54.md) · [Pulmonary edema and acute urticaria](ATLAS-KAPSAMI/denetim/M47-M48.md) · [M42–M46 and recording quality](ATLAS-KAPSAMI/denetim/M42-M46.md) · [M36–M41](ATLAS-KAPSAMI/denetim/M36-M41.md) · [M28–M35](ATLAS-KAPSAMI/denetim/M28-M35.md)

[Open Vitruvian](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/en/) · [Live atlas](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/en/#atlas) · [Telemetry](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/en/#telemetri) · [Türkçe](README.md)

Vitruvian is an interactive anatomy and disease atlas built by Synapse for the YTU Startup House & Meta Student Hackathon. This development branch covers 40 organs, tissues and regions and 113 clinical cases across 16 anatomical systems and four clinical fields. Each case has an interactive five-stage model and clinical notes. The first 81 cases also offer a silent recording. The atlas, measurement viewer and Meta Llama–powered health assistant are available in Turkish and English. [Production order for the new models](ATLAS-KAPSAMI/URETIM-SIRASI.txt)

## Compare anatomy in the Disease Atlas

[Explore aortic stenosis](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#atlas/aortic) · [Open the flow cutaway](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#atlas/aortic?sahne=aortic-valve)

Compare the openings at peak systole. Choose **Find the deposit** and tap a calcific nodule on the stenotic valve. Choose **Flow** and **Play the heartbeat** to follow blood leaving the left ventricle. The schematic and 3D animation share a phase. You can pause or change the phase from either view.

[49 cases](src/systems/caseReferences.ts) link to normal reference anatomy. Explore the right lower lobe in [pneumonia](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#atlas/organ/lungs/pneumonia) or the renal pelvis in [kidney stones](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#atlas/organ/kidneys/kidney-stone). Remove layers or adjust a cut plane. In animated cases, choose **Disease model** to reopen the animation.

Choose **Compare in 3D** for [aortic stenosis](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?compare=aortic), [mitral regurgitation](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?compare=mitral) or [myocardial infarction](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?compare=infarction). Both views use the same heart. Rotate them together and pause at any phase to compare the two sides.

The new animation depicts calcific stenosis of a three-leaflet valve. The [model notes](src/models/aortic/README.md) give anatomical references and limitations. This illustration contains no patient data and cannot provide clinical measurements. Other animations and the silent recordings are unchanged.

## 113 interactive anatomy cases

[Explore six new cases](ATLAS-KAPSAMI/denetim/M73-M78.md), [M67–M72](ATLAS-KAPSAMI/denetim/M67-M72.md), [M61–M66](ATLAS-KAPSAMI/denetim/M61-M66.md), [M55–M60](ATLAS-KAPSAMI/denetim/M55-M60.md), [M49–M54](ATLAS-KAPSAMI/denetim/M49-M54.md), [pulmonary edema and urticaria](ATLAS-KAPSAMI/denetim/M47-M48.md) or [view the first 81 cases in five stages each](ATLAS-KAPSAMI/denetim/MEKANIZMA-81.md). Open the [bronchial cross-section during an asthma attack](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#atlas/organ/airways/asthma?scene=asthma&atlas3d=1) and select **Focus**. As you choose stages, the camera follows the relevant structure. In **How it works**, you can slow down, pause and replay the process. Choose **Anatomical location** to return to the surrounding anatomy.

[Explore stroke](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#atlas/stroke?scene=stroke&atlas3d=1) · [The first 81 cases and clinical references, in Turkish](ATLAS-KAPSAMI/denetim/REFERANS-81.md)

Choose **3D anatomy** in the Disease Atlas to rotate the region, inspect a section or tap a structure to isolate it. Play, pause or scrub the comparison. **Disease model** returns to the original mechanism animation.

63 cases use Human Reference Atlas surfaces and 18 use BodyParts3D. Each view identifies its purpose as structural change, functional link or anatomical location. Colours, flows and regional changes are illustrative.

## 3D anatomy preview

[Open the 3D anatomy preview](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi) · [Explore the internal organs](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?model=female&view=organs)

These links open the preview directly in your browser. When running locally, choose **3D Anatomy** on the welcome screen or open `#anatomi`.

Choose a reference body and a view. Select a system name to isolate it, or use the eye controls to combine layers. Drag to rotate, scroll to zoom, and use the hand tool to pan. Select a structure on the model or search for **heart**, **brain**, **left kidney**, or **FMA7088**. Mapped organs link to the corresponding atlas and cases.

The [Human-Atlas](https://github.com/slorksmo/Human-Atlas/tree/5bb5713aab18d7fe9380c3339eb09f173491ea06) male reference has 2,234 parts in 15 layers, and the female reference has 1,220 parts in 18 layers. Coverage differs. The male lung view shows bronchial and vascular trees. The female reference also has lung surfaces. Supplemental bones in the female view come from the male model, and supplemental leg muscles come from another female reference. The preview has not been clinically validated for diagnosis or surgical planning.

Geometry and [credits](public/anatomy/credits.txt) are bundled locally. To rebuild from the [pinned upstream data](scripts/anatomy-source.json), run `npm run pack:anatomy`. To verify the viewer, run `npm test`, then `npm run build:site` and `npx playwright test tests/browser/anatomySystems.spec.ts tests/browser/anatomyPractice.spec.ts`.

### Phones and tablets

The overview opens with two lightweight geometry files. Select a system to load its original geometry. **Full detail** shows the size of the remaining visible layers. Quizzes wait for full resolution.

`npm run build:portable` prepares a 30.07 MB bilingual web bundle in `dist-app/` for future iOS and Android apps. Full-body detail layers and silent recordings load on demand. Use `npm run build:portable:offline` to include all models and recordings in the same directory (152.14 MB). The offline build has no size cap. The [review of the first 76 cases](ATLAS-KAPSAMI/denetim/KAYIT-76.md) led to 27 recordings being rendered again from the original models. The [anatomical review of all 81 cases](ATLAS-KAPSAMI/denetim/ANATOMI-81.md) led to corrections in 29 scenes and 28 new recordings. The [next review of 25 schematic models](ATLAS-KAPSAMI/denetim/GERCEKLIK-25.md) refined tissue layers, anatomical connections and motion. The 84 videos total 93.73 MB. The [M42–M46 quality report](ATLAS-KAPSAMI/denetim/M42-M46.md) documents the earlier recordings and lossless sources before these anatomical changes. Run `npm run test:portable` after either build. Native packaging and physical device validation are separate steps. [Size, caching, connectivity and testing notes in Turkish](ATLAS-KAPSAMI/denetim/MOBIL.md).

### Anatomy practice

Explore the [coronary vessels](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=coronary-male), [right eye](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=eye-female), [liver](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=liver-female) or [right knee ligaments](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=knee). [Study index, sources and review notes in Turkish](ATLAS-KAPSAMI/denetim/README.md)

[Heart and valves](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=heart) / [Aorta and great vessels](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=aorta) / [Lungs and bronchi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=lungs) / [Upper abdomen](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=abdomen) / [Right kidney](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=kidney) / [Brain and CSF pathways](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=brain) / [Right shoulder](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=shoulder)

Each of the 27 studies loads independently. Select a structure in **Explore** to see its Latin name, spatial relationships and function. Use the eye icons for dissection, compare standard views and move the coronal, sagittal or axial plane. **Highlight** brings the selected surface forward. Turn it off to check natural depth. Cut surfaces are open mesh boundaries. Materials and fibre patterns are illustrative.

**Test yourself** contains 395 questions across all regions. Pick the answer on the unlabelled model. After a wrong pick you can inspect the structure you chose and try again. Review includes incorrect first attempts, hints and revealed answers. Results last for the current round.

Regional geometry is copied at atlas resolution. A lightweight preview appears while the general body loads. The female brain layer is reflected on the X axis to reconcile source hemisphere labels with body coordinates. Model provenance and reading links are available in each region. The content has not undergone independent clinical review.

### Inspect anatomical connections

In the [right coronary artery](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=coronary-male), [visual pathway](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=visual-pathway), [liver](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=liver-female) or [urinary tract](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#anatomi?study=urinary) view, choose a name under **Connections**. Toggle **Guide** or **Added surface** to compare the source at the same angle. Five turquoise guides show direction only. A turquoise band marks a short surface reconstructed from the terminal cross-section of the left optic nerve. Quizzes hide this layer.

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
