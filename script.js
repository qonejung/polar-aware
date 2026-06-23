let articleData = null;
let resultGenerated = null;
let currentModel = 'chatgpt'; // Default active model

const symptomsDef = [
    { id: "symptom_1", key: "symptom_1_breakdown_of_communication", name: "S1. Breakdown of Communication", class: "hl-s1", color: "var(--s1-color)" },
    { id: "symptom_2", key: "symptom_2_discrediting_information", name: "S2. Discrediting Information", class: "hl-s2", color: "var(--s2-color)" },
    { id: "symptom_3", key: "symptom_3_erasure_of_complexities", name: "S3. Erasure of Complexities", class: "hl-s3", color: "var(--s3-color)" },
    { id: "symptom_4", key: "symptom_4_attention_to_extreme_voices", name: "S4. Attention to Extreme Voices", class: "hl-s4", color: "var(--s4-color)" },
    { id: "symptom_5", key: "symptom_5_exclusion_through_emotions", name: "S5. Exclusion through Emotions", class: "hl-s5", color: "var(--s5-color)" }
];

// Modified to accept a model key and dynamically fetch corresponding file
async function loadData(modelName) {
    try {
        // Only load article once if it's already cached
        if (!articleData) {
            const articleRes = await fetch('news_article.json');
            articleData = await articleRes.json();
        }

        // Dynamically fetch the selected model file
        const resultRes = await fetch(`result_${modelName}.json`);
        resultGenerated = await resultRes.json();

        // Reset the details instruction card when switching models
        document.getElementById('intervention-card').style.display = 'none';

        renderPrototype();
    } catch (error) {
        console.error("An error occurred while loading data:", error);
        document.getElementById('article-title').innerText = "Error loading data. Please ensure JSON files are in the same folder and running on a web server.";
    }
}

function normalizeText(text) {
    return text.replace(/[\u201C\u201D\u2018\u2019"'`]/g, '') 
               .replace(/\s+/g, ' ')                        
               .trim();
}

function renderPrototype() {
    document.getElementById('article-title').innerText = articleData.title;
    document.getElementById('overall-summary').innerText = resultGenerated.overall_summary;
    
    // Fallback logic to support multiple schema key definitions seamlessly
    document.getElementById('overall-strategy').innerText = resultGenerated.critical_reading_points || resultGenerated.overall_depolarization_strategy;

    const listContainer = document.getElementById('symptoms-list');
    listContainer.innerHTML = '';
    
    symptomsDef.forEach(def => {
        const targetSymptom = resultGenerated[def.key];
        const score = targetSymptom.score_1_to_5;
        const fillWidth = (score / 5) * 100;

        const row = document.createElement('div');
        row.className = 'symptom-row';
        row.innerHTML = `
            <div>
                <span class="symptom-badge" style="background-color: ${def.color}; border: 1px solid #aaa;"></span>
                <strong>${def.name}</strong>
            </div>
            <div>
                <span><b>${score}</b> / 5</span>
                <div class="score-bar-bg"><div class="score-bar-fill" style="width: ${fillWidth}%;"></div></div>
            </div>
        `;
        listContainer.appendChild(row);
    });

    const bodyContainer = document.getElementById('article-body');
    bodyContainer.innerHTML = '';

    articleData.body.forEach(paragraphText => {
        let updatedParagraph = paragraphText;

        symptomsDef.forEach(def => {
            const targetSymptom = resultGenerated[def.key];
            if (targetSymptom && targetSymptom.evidence_and_rewrites) {
                targetSymptom.evidence_and_rewrites.forEach((item, idx) => {
                    const rawQuote = item.quote;
                    
                    if (updatedParagraph.includes(rawQuote)) {
                        const highlightHtml = `<span class="hl ${def.class}" data-symptom-key="${def.key}" data-index="${idx}">${rawQuote}</span>`;
                        updatedParagraph = updatedParagraph.replace(rawQuote, highlightHtml);
                    } else {
                        const normParagraph = normalizeText(updatedParagraph);
                        const normQuote = normalizeText(rawQuote);

                        if (normParagraph.includes(normQuote) && rawQuote.length > 5) {
                            try {
                                const escapedQuote = rawQuote.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')
                                                             .replace(/[\u201C\u201D\u2018\u2019"'`]/g, "."); 
                                const regex = new RegExp(escapedQuote, 'g');
                                if (regex.test(paragraphText)) {
                                    updatedParagraph = paragraphText.replace(regex, (match) => {
                                        return `<span class="hl ${def.class}" data-symptom-key="${def.key}" data-index="${idx}">${match}</span>`;
                                    });
                                }
                            } catch(e) {
                                console.log("Regex fallback structural match skip.");
                            }
                        }
                    }
                });
            }
        });

        const pTag = document.createElement('p');
        pTag.innerHTML = updatedParagraph;
        bodyContainer.appendChild(pTag);
    });

    bindHighlightEvents();
}

function bindHighlightEvents() {
    const highlights = document.querySelectorAll('.hl');
    const card = document.getElementById('intervention-card');
    const cOriginal = document.getElementById('card-original');
    const cWhy = document.getElementById('card-why');
    const cGuide = document.getElementById('card-guide');
    const cRewrite = document.getElementById('card-rewrite');

    highlights.forEach(el => {
        el.addEventListener('click', () => {
            const symptomKey = el.getAttribute('data-symptom-key');
            const index = parseInt(el.getAttribute('data-index'));
            
            const targetData = resultGenerated[symptomKey];
            const item = targetData.evidence_and_rewrites[index]; 

            cOriginal.innerText = `"${el.innerText}"`;
            
            // Adaptive interface mapping supporting both schema versions smoothly
            cWhy.innerText = item.why_this_quote_matters || targetData.why_it_matters;
            cGuide.innerText = item.how_it_could_be_rephrased || targetData.depolarized_revision_guidance;
            cRewrite.innerText = `✨ Less-Polarizing Alternative:\n"${item.example_neutral_rewrite}"`;
            
            card.style.display = 'block';
            card.style.borderLeftColor = window.getComputedStyle(el).backgroundColor;
            card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
    });
}

// Initializing interactive model toggle buttons
function initModelSelector() {
    const buttons = document.querySelectorAll('.model-btn');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active style from all buttons
            buttons.forEach(b => b.classList.remove('active'));
            // Highlight the selected model button
            btn.classList.add('active');
            
            currentModel = btn.getAttribute('data-model');
            loadData(currentModel);
        });
    });
}

window.onload = function() {
    initModelSelector();
    loadData(currentModel);
};