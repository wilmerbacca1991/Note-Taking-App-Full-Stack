const express = require('express');
const router = express.Router();
const { HfInference } = require('@huggingface/inference');

// Initialize Hugging Face
const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);
const AI_TIMEOUT_MS = 20000;

console.log('🤖 AI Routes loaded - API Key:', process.env.HUGGINGFACE_API_KEY ? 'PRESENT ✅' : 'MISSING ❌');

function withTimeout(promise, timeoutMs = AI_TIMEOUT_MS) {
    return Promise.race([
        promise,
        new Promise((_, reject) =>
            setTimeout(() => reject(new Error(`Timeout after ${Math.floor(timeoutMs / 1000)} seconds`)), timeoutMs)
        )
    ]);
}

function isWarmupOrTimeoutError(error) {
    const message = (error?.message || '').toLowerCase();
    return message.includes('timeout') || message.includes('loading') || message.includes('503');
}

function buildFallbackSummary(text) {
    return (text || '')
        .split(/(?<=[.!?])\s+/)
        .map((sentence) => sentence.trim())
        .filter(Boolean)
        .slice(0, 2)
        .join(' ')
        .trim();
}

function buildFallbackActions(text) {
    const lines = (text || '')
        .split(/[\n.!?]/)
        .map((line) => line.trim())
        .filter(Boolean);

    const actionPattern = /(need to|should|must|todo|to\s+[a-z]|send|call|prepare|update|review|complete|finish|schedule|follow\s*up)/i;
    const actions = lines
        .filter((line) => actionPattern.test(line))
        .slice(0, 6);

    return actions.length > 0 ? actions : lines.slice(0, 4);
}

function normalizeActionText(text) {
    return (text || '')
        .replace(/^[-*•\d.)\s]+/, '')
        .replace(/^\s*(we need to|i need to|need to|should|must|todo:?|to)\s+/i, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function capitalizeFirst(text) {
    if (!text) {
        return text;
    }

    return text.charAt(0).toUpperCase() + text.slice(1);
}

function inferPriority(text) {
    const normalized = (text || '').toLowerCase();

    if (/(urgent|asap|immediately|today|critical|blocker)/i.test(normalized)) {
        return 'High';
    }

    if (/(tomorrow|this week|soon|next|follow up)/i.test(normalized)) {
        return 'Medium';
    }

    return 'Low';
}

function buildActionItemsFromText(text, limit = 6) {
    const rawLines = (text || '')
        .split(/[\n.!?;]/)
        .map((line) => line.trim())
        .filter(Boolean);

    const actionPattern = /(need to|should|must|todo|to\s+[a-z]|send|call|prepare|update|review|complete|finish|schedule|follow\s*up|email|draft|create|fix|plan|organize|submit|book|arrange)/i;
    const seen = new Set();
    const results = [];

    for (const line of rawLines) {
        if (!actionPattern.test(line)) {
            continue;
        }

        const normalizedAction = normalizeActionText(line);
        if (!normalizedAction || normalizedAction.length < 4) {
            continue;
        }

        const dedupeKey = normalizedAction.toLowerCase();
        if (seen.has(dedupeKey)) {
            continue;
        }
        seen.add(dedupeKey);

        const priority = inferPriority(line);
        const formattedAction = `${priority}: ${capitalizeFirst(normalizedAction)}`;
        results.push(formattedAction);

        if (results.length >= limit) {
            break;
        }
    }

    return results;
}

// Summarization endpoint
router.post('/summarize', async (req, res) => {
    console.log('📝 === SUMMARIZE REQUEST RECEIVED ===');
    console.log('Body:', req.body);
    
    try {
        const { content } = req.body;
        
        if (!content || content.trim().length < 50) {
            console.log('❌ Content too short');
            return res.status(400).json({ 
                error: 'Note content is too short to summarize. Need at least 50 characters.' 
            });
        }

        console.log('📤 Calling Hugging Face API...');
        console.log('Content length:', content.length);
        
        const result = await withTimeout(
            hf.summarization({
                model: 'facebook/bart-large-cnn',
                inputs: content,
                parameters: {
                    max_length: 130,
                    min_length: 30
                }
            })
        );

        console.log('✅ Summary received:', result);
        
        res.json({ 
            summary: result.summary_text 
        });

    } catch (error) {
        console.error('❌ SUMMARIZATION ERROR:', error.message);
        console.error('Full error:', error);

        if (isWarmupOrTimeoutError(error)) {
            const fallbackSummary = buildFallbackSummary(req.body?.content || '');
            return res.json({
                summary: fallbackSummary || 'Summary unavailable right now. Please retry shortly.',
                fallback: true,
                warning: 'Model warming up. Returned fallback summary.'
            });
        }

        res.status(500).json({ 
            error: 'Failed to generate summary: ' + error.message
        });
    }
});

// Tag generation endpoint
router.post('/generate-tags', async (req, res) => {
    console.log('🏷️ === TAG GENERATION REQUEST RECEIVED ===');
    console.log('Body:', req.body);
    
    try {
        const { content, title } = req.body;
        
        if (!content || content.trim().length < 30) {
            console.log('❌ Content too short');
            return res.status(400).json({ 
                error: 'Note content is too short. Need at least 30 characters.' 
            });
        }
        
        const textToAnalyze = title ? `${title}\n${content}` : content;
        
        console.log('📤 Calling Hugging Face API...');
        console.log('Text to analyze length:', textToAnalyze.length);
        console.log('First 100 chars:', textToAnalyze.substring(0, 100));
        
        const result = await withTimeout(
            hf.zeroShotClassification({
                model: 'facebook/bart-large-mnli',
                inputs: textToAnalyze,
                parameters: {
                    candidate_labels: [
                        'work', 'personal', 'ideas', 'todo', 'meeting', 
                        'project', 'research', 'finance', 'health', 'travel',
                        'education', 'shopping', 'goals', 'recipes', 'journal'
                    ]
                }
            })
        );

        console.log('✅ AI Response received');
        console.log('Response type:', typeof result);
        console.log('Is array?', Array.isArray(result));
        console.log('Full response:', JSON.stringify(result, null, 2));

        // Parse response with comprehensive error handling
        let tags = [];
        
        try {
            if (Array.isArray(result) && result.length > 0) {
                console.log('📊 Processing array response');
                if (result[0]?.labels && result[0]?.scores) {
                    const topResult = result[0];
                    tags = topResult.labels
                        .filter((_, index) => (topResult.scores[index] || 0) > 0.2)
                        .slice(0, 3);

                    if (tags.length === 0) {
                        tags = topResult.labels.slice(0, 3);
                    }
                } else if (result[0]?.label) {
                    const ranked = [...result].sort((a, b) => (b.score || 0) - (a.score || 0));
                    tags = ranked
                        .filter((item) => (item.score || 0) > 0.2)
                        .map((item) => item.label)
                        .slice(0, 3);

                    if (tags.length === 0) {
                        tags = ranked.map((item) => item.label).slice(0, 3);
                    }
                }
            } else if (result && result.labels && result.scores) {
                console.log('📊 Processing object response');
                tags = result.labels
                    .filter((_, index) => (result.scores[index] || 0) > 0.2)
                    .slice(0, 3);
                
                if (tags.length === 0) {
                    tags = result.labels.slice(0, 3);
                }
            } else {
                console.log('⚠️ Unexpected response format, using fallback tags');
                tags = ['general', 'note', 'misc'];
            }
        } catch (parseError) {
            console.error('❌ Error parsing AI response:', parseError);
            tags = ['general', 'note'];
        }

        console.log('📊 Final tags:', tags);
        
        res.json({ tags });

    } catch (error) {
        console.error('❌ TAG GENERATION ERROR:', error.message);
        console.error('Full error:', error);
        console.error('Stack:', error.stack);

        if (isWarmupOrTimeoutError(error)) {
            return res.status(503).json({
                error: 'Tag model is warming up. Please retry in a few seconds.',
                code: 'MODEL_WARMING_UP',
                retryAfterSeconds: 8
            });
        }

        res.status(500).json({ 
            error: 'Failed to generate tags: ' + error.message
        });
    }
});

// Action extraction endpoint
router.post('/extract-actions', async (req, res) => {
    try {
        const { content, title } = req.body;

        if (!content || content.trim().length < 30) {
            return res.status(400).json({
                error: 'Note content is too short. Need at least 30 characters.'
            });
        }

        const textToAnalyze = title ? `${title}\n${content}` : content;

        const directActions = buildActionItemsFromText(textToAnalyze);
        if (directActions.length >= 2) {
            return res.json({ actions: directActions });
        }

        const summaryResult = await withTimeout(
            hf.summarization({
                model: 'facebook/bart-large-cnn',
                inputs: textToAnalyze,
                parameters: {
                    max_length: 140,
                    min_length: 35
                }
            })
        );

        const rawText = summaryResult?.summary_text || textToAnalyze;
        const summaryActions = buildActionItemsFromText(rawText);
        const mergedActions = [...directActions, ...summaryActions]
            .filter((action, index, array) => array.indexOf(action) === index)
            .slice(0, 6);

        if (mergedActions.length > 0) {
            return res.json({ actions: mergedActions });
        }

        const fallbackActions = buildFallbackActions(textToAnalyze)
            .slice(0, 4)
            .map((line) => `${inferPriority(line)}: ${capitalizeFirst(normalizeActionText(line) || line)}`);

        return res.json({ actions: fallbackActions.length ? fallbackActions : ['No clear action items found.'] });
    } catch (error) {
        if (isWarmupOrTimeoutError(error)) {
            const fallbackActions = buildFallbackActions(req.body?.content || '')
                .map((line) => `${inferPriority(line)}: ${capitalizeFirst(normalizeActionText(line) || line)}`);
            return res.json({
                actions: fallbackActions.length > 0 ? fallbackActions : ['No clear action items found.'],
                fallback: true,
                warning: 'Model warming up. Returned fallback actions.'
            });
        }

        res.status(500).json({
            error: 'Failed to extract action items: ' + error.message
        });
    }
});

module.exports = router;