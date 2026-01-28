/* ========================================
   CV MATCHER - ANALYSIS ENGINE
   ATS-focused keyword extraction and matching
   ======================================== */

// ========================================
// CONSTANTS
// ========================================

const STOP_WORDS = new Set([
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he',
    'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the', 'to', 'was', 'will', 'with',
    'the', 'this', 'but', 'they', 'have', 'had', 'what', 'when', 'where', 'who', 'which',
    'can', 'could', 'would', 'should', 'may', 'might', 'must', 'shall', 'will', 'our',
    'your', 'their', 'you', 'we', 'or', 'not', 'been', 'being', 'do', 'does', 'did'
]);

const ACTION_VERBS = [
    'achieved', 'improved', 'developed', 'created', 'managed', 'led', 'implemented',
    'designed', 'built', 'optimized', 'increased', 'reduced', 'established',
    'launched', 'delivered', 'executed', 'coordinated', 'analyzed', 'resolved',
    'generated', 'streamlined', 'enhanced', 'facilitated', 'orchestrated',
    'spearheaded', 'transformed', 'accelerated', 'pioneered', 'drove'
];

// Common technical skills and patterns
const TECHNICAL_PATTERNS = [
    /\b[A-Z][a-z]*[A-Z][a-z]+\b/g, // CamelCase (e.g., JavaScript, TypeScript)
    /\b[A-Z]{2,}\b/g, // Acronyms (e.g., API, SQL, AWS)
    /\b\d+\+?\s*years?\b/gi, // Years of experience
    /\b[a-z]+\.[a-z]+\b/gi, // Dotted notation (e.g., React.js, Node.js)
];

// ========================================
// UTILITY FUNCTIONS
// ========================================

/**
 * Clean and normalize text for analysis
 */
function normalizeText(text) {
    return text
        .toLowerCase()
        .replace(/[^\w\s.+-]/g, ' ') // Keep dots, plus, hyphen for tech terms
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * Extract words from text
 */
function extractWords(text) {
    return text
        .split(/\s+/)
        .filter(word => word.length > 2 && !STOP_WORDS.has(word));
}

/**
 * Extract n-grams (multi-word phrases)
 */
function extractNGrams(words, n) {
    const ngrams = [];
    for (let i = 0; i <= words.length - n; i++) {
        ngrams.push(words.slice(i, i + n).join(' '));
    }
    return ngrams;
}

/**
 * Extract keywords from text using multiple strategies
 */
function extractKeywords(text, minFrequency = 1) {
    const keywords = new Map();
    const normalized = normalizeText(text);
    const words = extractWords(normalized);

    // Extract single words
    words.forEach(word => {
        if (word.length > 2) {
            keywords.set(word, (keywords.get(word) || 0) + 1);
        }
    });

    // Extract bigrams (2-word phrases)
    const bigrams = extractNGrams(words, 2);
    bigrams.forEach(bigram => {
        if (!bigram.split(' ').some(w => STOP_WORDS.has(w))) {
            keywords.set(bigram, (keywords.get(bigram) || 0) + 1);
        }
    });

    // Extract trigrams (3-word phrases)
    const trigrams = extractNGrams(words, 3);
    trigrams.forEach(trigram => {
        const trigramWords = trigram.split(' ');
        if (trigramWords.length === 3 && !trigramWords.some(w => STOP_WORDS.has(w))) {
            keywords.set(trigram, (keywords.get(trigram) || 0) + 1);
        }
    });

    // Extract technical terms (CamelCase, acronyms, etc.)
    TECHNICAL_PATTERNS.forEach(pattern => {
        const matches = text.match(pattern) || [];
        matches.forEach(match => {
            const normalized = match.toLowerCase();
            keywords.set(normalized, (keywords.get(normalized) || 0) + 1);
        });
    });

    // Filter by minimum frequency and return sorted
    return Array.from(keywords.entries())
        .filter(([_, freq]) => freq >= minFrequency)
        .sort((a, b) => b[1] - a[1])
        .map(([keyword]) => keyword);
}

/**
 * Calculate similarity between two strings (simple fuzzy matching)
 */
function calculateSimilarity(str1, str2) {
    const s1 = str1.toLowerCase();
    const s2 = str2.toLowerCase();

    if (s1 === s2) return 1.0;
    if (s1.includes(s2) || s2.includes(s1)) return 0.8;

    // Check for stemming similarity (e.g., "manage" vs "managed")
    const stem1 = s1.substring(0, Math.min(s1.length, 5));
    const stem2 = s2.substring(0, Math.min(s2.length, 5));
    if (stem1 === stem2 && stem1.length > 3) return 0.6;

    return 0;
}

/**
 * Find matched keywords between CV and job description
 */
function findMatches(cvKeywords, jobKeywords) {
    const matched = new Set();
    const missing = [];

    jobKeywords.forEach(jobKeyword => {
        let isMatched = false;

        cvKeywords.forEach(cvKeyword => {
            const similarity = calculateSimilarity(cvKeyword, jobKeyword);
            if (similarity > 0.7) {
                matched.add(jobKeyword);
                isMatched = true;
            }
        });

        if (!isMatched) {
            missing.push(jobKeyword);
        }
    });

    return {
        matched: Array.from(matched),
        missing: missing
    };
}

/**
 * Calculate match score percentage
 */
function calculateMatchScore(matched, total) {
    if (total === 0) return 0;
    return Math.round((matched / total) * 100);
}

/**
 * Generate recommendations based on analysis
 */
function generateRecommendations(cvText, jobText, missingKeywords, matchedKeywords) {
    const recommendations = [];

    // Prioritize missing keywords
    const highPriorityKeywords = missingKeywords.slice(0, 8);
    const mediumPriorityKeywords = missingKeywords.slice(8, 15);

    // Recommendation 1: Add missing high-priority keywords
    if (highPriorityKeywords.length > 0) {
        recommendations.push({
            icon: '🎯',
            title: 'Add High-Priority Keywords',
            description: `The job description emphasizes these keywords: ${highPriorityKeywords.slice(0, 5).join(', ')}. If you have experience with these, incorporate them naturally into your CV. Add them to your skills section or describe relevant projects where you used them.`,
            priority: 'high'
        });
    }

    // Recommendation 2: Use action verbs
    const cvLower = cvText.toLowerCase();
    const usedActionVerbs = ACTION_VERBS.filter(verb => cvLower.includes(verb));
    const unusedActionVerbs = ACTION_VERBS.filter(verb => !cvLower.includes(verb));

    if (unusedActionVerbs.length > 0 && usedActionVerbs.length < 5) {
        recommendations.push({
            icon: '💪',
            title: 'Strengthen Your Action Verbs',
            description: `Use powerful action verbs to describe your achievements. Consider replacing generic verbs with impactful ones like: ${unusedActionVerbs.slice(0, 6).join(', ')}. For example, instead of "was responsible for," use "led" or "managed."`,
            priority: 'high'
        });
    }

    // Recommendation 3: Quantify achievements
    const hasNumbers = /\d+%|\d+\+|increased|reduced|improved|grew/gi.test(cvText);
    if (!hasNumbers) {
        recommendations.push({
            icon: '📈',
            title: 'Add Quantifiable Achievements',
            description: 'Strengthen your CV by adding specific numbers and metrics. For example: "Increased sales by 25%", "Managed team of 10", "Reduced processing time by 30%". Numbers make your achievements more credible and impressive to ATS systems.',
            priority: 'high'
        });
    }

    // Recommendation 4: Match job-specific terminology
    if (mediumPriorityKeywords.length > 0) {
        recommendations.push({
            icon: '🔤',
            title: 'Use Job-Specific Terminology',
            description: `Consider incorporating these terms if relevant to your experience: ${mediumPriorityKeywords.slice(0, 5).join(', ')}. Use the exact phrasing from the job description when describing similar experiences.`,
            priority: 'medium'
        });
    }

    // Recommendation 5: Optimize formatting for ATS
    recommendations.push({
        icon: '📝',
        title: 'Ensure ATS-Friendly Formatting',
        description: 'Use standard section headings like "Work Experience", "Skills", "Education". Avoid tables, text boxes, headers/footers, and images. Use standard fonts and bullet points. Save as .docx or PDF with selectable text.',
        priority: 'medium'
    });

    // Recommendation 6: Tailor job title and summary
    const jobTitleMatch = jobText.match(/(?:position|role|title):\s*([^\n]+)/i);
    if (jobTitleMatch) {
        recommendations.push({
            icon: '👔',
            title: 'Tailor Your Professional Summary',
            description: `Create a professional summary at the top of your CV that mirrors the job requirements. Highlight your experience with the matched keywords you already have: ${matchedKeywords.slice(0, 5).join(', ')}.`,
            priority: 'medium'
        });
    }

    // Recommendation 7: Skills section optimization
    if (matchedKeywords.length > 0) {
        recommendations.push({
            icon: '🛠️',
            title: 'Optimize Your Skills Section',
            description: `Create a dedicated "Skills" or "Technical Skills" section prominently featuring your matched competencies: ${matchedKeywords.slice(0, 8).join(', ')}. Group related skills together (e.g., Programming Languages, Tools, Soft Skills).`,
            priority: 'low'
        });
    }

    // Recommendation 8: Keyword placement
    recommendations.push({
        icon: '📍',
        title: 'Strategic Keyword Placement',
        description: 'Place important keywords in multiple sections of your CV (summary, work experience, skills). ATS systems scan the entire document, so repeating relevant keywords naturally throughout increases your match score.',
        priority: 'low'
    });

    return recommendations;
}

// ========================================
// UI FUNCTIONS
// ========================================

/**
 * Display match score
 */
function displayScore(score) {
    const scoreValue = document.getElementById('scoreValue');
    const progressFill = document.getElementById('progressFill');

    scoreValue.textContent = `${score}%`;
    progressFill.style.width = `${score}%`;

    // Add color class based on score
    scoreValue.classList.remove('high', 'medium', 'low');
    if (score >= 70) {
        scoreValue.classList.add('high');
    } else if (score >= 40) {
        scoreValue.classList.add('medium');
    } else {
        scoreValue.classList.add('low');
    }
}

/**
 * Display keywords
 */
function displayKeywords(keywords, containerId, found = true) {
    const container = document.getElementById(containerId);
    const keywordsList = container.querySelector('.keywords-list') || container;

    keywordsList.innerHTML = '';

    const displayCount = Math.min(keywords.length, 20); // Limit display

    for (let i = 0; i < displayCount; i++) {
        const keyword = keywords[i];
        const tag = document.createElement('span');
        tag.className = `keyword-tag keyword-tag--${found ? 'found' : 'missing'}`;
        tag.innerHTML = `
      <span class="keyword-tag__icon">${found ? '✓' : '○'}</span>
      ${keyword}
    `;
        keywordsList.appendChild(tag);
    }

    if (keywords.length === 0) {
        keywordsList.innerHTML = `<p style="color: var(--color-text-muted);">${found ? 'No keywords found' : 'All keywords matched!'}</p>`;
    }
}

/**
 * Display statistics
 */
function displayStatistics(matched, missing, total) {
    const container = document.getElementById('statistics');

    container.innerHTML = `
    <div style="margin-bottom: var(--space-md);">
      <div style="display: flex; justify-content: space-between; margin-bottom: var(--space-xs);">
        <span>Total Keywords:</span>
        <strong>${total}</strong>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: var(--space-xs);">
        <span style="color: var(--color-keyword-found);">Matched:</span>
        <strong style="color: var(--color-keyword-found);">${matched}</strong>
      </div>
      <div style="display: flex; justify-content: space-between;">
        <span style="color: var(--color-keyword-missing);">Missing:</span>
        <strong style="color: var(--color-keyword-missing);">${missing}</strong>
      </div>
    </div>
  `;
}

/**
 * Display recommendations
 */
function displayRecommendations(recommendations) {
    const list = document.getElementById('recommendationsList');
    list.innerHTML = '';

    recommendations.forEach(rec => {
        const item = document.createElement('li');
        item.className = 'recommendation-item';
        item.innerHTML = `
      <div class="recommendation-item__header">
        <span class="recommendation-item__icon">${rec.icon}</span>
        <div class="recommendation-item__content">
          <h4 class="recommendation-item__title">${rec.title}</h4>
          <p class="recommendation-item__description">${rec.description}</p>
          <span class="recommendation-item__priority recommendation-item__priority--${rec.priority}">
            ${rec.priority} priority
          </span>
        </div>
      </div>
    `;
        list.appendChild(item);
    });
}

/**
 * Show results section with animation
 */
function showResults() {
    const results = document.getElementById('results');
    results.classList.add('active');

    // Scroll to results
    setTimeout(() => {
        results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 300);
}

/**
 * Main analysis function
 */
function analyzeMatch() {
    const cvText = document.getElementById('cvInput').value.trim();
    const jobText = document.getElementById('jobInput').value.trim();

    // Validation
    if (!cvText || !jobText) {
        alert('Please enter both your CV and the job description.');
        return;
    }

    // Show loading state
    const analyzeBtn = document.getElementById('analyzeBtn');
    const originalText = analyzeBtn.innerHTML;
    analyzeBtn.innerHTML = '<span class="loading-spinner"></span> <span class="btn__text">Analyzing...</span>';
    analyzeBtn.disabled = true;

    // Simulate processing time for better UX
    setTimeout(() => {
        try {
            // Extract keywords
            const cvKeywords = extractKeywords(cvText, 1);
            const jobKeywords = extractKeywords(jobText, 1);

            // Find matches
            const { matched, missing } = findMatches(cvKeywords, jobKeywords);

            // Calculate score
            const totalKeywords = jobKeywords.length;
            const matchedCount = matched.length;
            const missingCount = missing.length;
            const score = calculateMatchScore(matchedCount, totalKeywords);

            // Generate recommendations
            const recommendations = generateRecommendations(cvText, jobText, missing, matched);

            // Display results
            displayScore(score);
            displayKeywords(matched, 'matchedKeywords', true);
            displayKeywords(missing, 'missingKeywords', false);
            displayStatistics(matchedCount, missingCount, totalKeywords);
            displayRecommendations(recommendations);

            // Show results section
            showResults();

        } catch (error) {
            console.error('Analysis error:', error);
            alert('An error occurred during analysis. Please try again.');
        } finally {
            // Restore button
            analyzeBtn.innerHTML = originalText;
            analyzeBtn.disabled = false;
        }
    }, 1000);
}

/**
 * Copy recommendations to clipboard
 */
function copyRecommendations() {
    const recommendations = Array.from(document.querySelectorAll('.recommendation-item'));

    let text = '📋 CV OPTIMIZATION RECOMMENDATIONS\n';
    text += '='.repeat(50) + '\n\n';

    recommendations.forEach((rec, index) => {
        const title = rec.querySelector('.recommendation-item__title').textContent;
        const description = rec.querySelector('.recommendation-item__description').textContent;
        const priority = rec.querySelector('.recommendation-item__priority').textContent;

        text += `${index + 1}. ${title} [${priority}]\n`;
        text += `   ${description}\n\n`;
    });

    // Copy to clipboard
    navigator.clipboard.writeText(text).then(() => {
        const copyBtn = document.getElementById('copyBtn');
        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = '<span class="btn__text">✓ Copied!</span>';

        setTimeout(() => {
            copyBtn.innerHTML = originalText;
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy:', err);
        alert('Failed to copy to clipboard. Please try again.');
    });
}

// ========================================
// EVENT LISTENERS
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    // Analyze button
    document.getElementById('analyzeBtn').addEventListener('click', analyzeMatch);

    // Copy button
    document.getElementById('copyBtn').addEventListener('click', copyRecommendations);

    // Enter key in textareas (optional: Ctrl+Enter to analyze)
    document.querySelectorAll('textarea').forEach(textarea => {
        textarea.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                analyzeMatch();
            }
        });
    });
});
