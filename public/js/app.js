const API_URL = 'http://localhost:3000/api';
let token = localStorage.getItem('token') || null;
let currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
let editingNoteId = null;
let selectedTags = [];
let selectedTagColors = {};
let nextPinColorIndex = 0;
let currentTheme = localStorage.getItem('theme') || 'light';

const TAG_PIN_COLORS = ['#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#84cc16'];
const TAG_PIN_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M16 3a1 1 0 0 1 .707 1.707L15.414 6H18a1 1 0 0 1 .8 1.6L16 11v3a1 1 0 0 1-.293.707l-3 3a1 1 0 0 1-1.414 0L10 16.414l-4.293 4.293a1 1 0 1 1-1.414-1.414L8.586 15H6a1 1 0 0 1-.8-1.6L8 9V6a1 1 0 0 1 .293-.707l3-3A1 1 0 0 1 12.707 2L14 3.293l1.293-1.293A1 1 0 0 1 16 3Z"/></svg>';

window.onload = () => {
    applyTheme(currentTheme);
    if (token) {
        showNotesSection();
        renderCurrentUserInfo();
        getNotes();
    }
};

function applyTheme(theme) {
    currentTheme = theme === 'dark' ? 'dark' : 'light';
    document.body.setAttribute('data-theme', currentTheme);
    localStorage.setItem('theme', currentTheme);
    syncThemeButtons();
}

function syncThemeButtons() {
    const label = currentTheme === 'dark' ? '☀️ Light' : '🌙 Dark';
    const authToggle = document.getElementById('theme-toggle-auth');
    const headerToggle = document.getElementById('theme-toggle-header');

    if (authToggle) {
        authToggle.textContent = label;
    }

    if (headerToggle) {
        headerToggle.textContent = label;
    }
}

function getCurrentUserAvatarLabel() {
    if (!currentUser) {
        return 'U';
    }

    const source = currentUser.username || currentUser.email || 'U';
    return String(source).trim().charAt(0).toUpperCase() || 'U';
}

function renderCurrentUserAvatar() {
    const avatarElement = document.getElementById('current-user-avatar');
    if (!avatarElement) {
        return;
    }

    if (!currentUser) {
        avatarElement.textContent = 'U';
        avatarElement.style.backgroundImage = 'none';
        avatarElement.classList.remove('has-photo');
        return;
    }

    const profilePicture = currentUser.profilePicture || '';
    if (profilePicture) {
        avatarElement.textContent = '';
        avatarElement.style.backgroundImage = `url('${profilePicture}')`;
        avatarElement.classList.add('has-photo');
        return;
    }

    avatarElement.textContent = getCurrentUserAvatarLabel();
    avatarElement.style.backgroundImage = 'none';
    avatarElement.classList.remove('has-photo');
}

function toggleTheme() {
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
}

function showRegister() {
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('register-form').style.display = 'block';
}

function showLogin() {
    document.getElementById('register-form').style.display = 'none';
    document.getElementById('login-form').style.display = 'block';
}

async function register() {
    const username = document.getElementById('register-username').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });

        const data = await response.json();

        if (response.ok) {
            alert('Registration successful! Please login.');
            showLogin();
        } else {
            alert(data.message);
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

async function login() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            token = data.token;
            localStorage.setItem('token', token);
            currentUser = data.user || { email, profilePicture: '' };
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            showNotesSection();
            renderCurrentUserInfo();
            renderCurrentUserAvatar();

            const notesPromise = getNotes();
            await showWelcomeBackCard(currentUser.username || 'there');
            await notesPromise;
        } else {
            alert(data.message);
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Could not read the selected file.'));
        reader.readAsDataURL(file);
    });
}

async function updateProfilePicture(profilePicture) {
    const response = await fetch(`${API_URL}/auth/profile-picture`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': token
        },
        body: JSON.stringify({ profilePicture })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Could not update profile picture.');
    }

    currentUser = data.user;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    renderCurrentUserInfo();
    renderCurrentUserAvatar();
}

async function handleProfilePictureSelection(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) {
        return;
    }

    try {
        const dataUrl = await readFileAsDataUrl(file);
        await updateProfilePicture(dataUrl);
        alert('Profile picture updated successfully.');
    } catch (error) {
        alert('Error: ' + error.message);
    } finally {
        event.target.value = '';
    }
}

function logout() {
    token = null;
    currentUser = null;
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    renderCurrentUserInfo();
    renderCurrentUserAvatar();
    document.getElementById('notes-section').style.display = 'none';
    document.getElementById('auth-section').style.display = 'block';
}

function showNotesSection() {
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('notes-section').style.display = 'block';
}

function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function showWelcomeBackCard(username) {
    const overlay = document.getElementById('welcome-overlay');
    const nameElement = document.getElementById('welcome-username');

    if (!overlay || !nameElement) {
        return;
    }

    nameElement.textContent = username || 'there';
    overlay.classList.remove('is-fading-out');
    overlay.classList.add('is-visible');

    requestAnimationFrame(() => {
        overlay.classList.add('is-entering');
    });

    await delay(650);

    overlay.classList.remove('is-entering');
    overlay.classList.add('is-fading-out');

    await delay(820);

    overlay.classList.remove('is-fading-out', 'is-visible');
    nameElement.textContent = '';
}

function renderCurrentUserInfo() {
    const userInfoElement = document.getElementById('current-user-info');
    if (!userInfoElement) {
        return;
    }

    if (!currentUser) {
        userInfoElement.textContent = '';
        return;
    }

    const username = currentUser.username || 'User';
    const email = currentUser.email ? ` (${currentUser.email})` : '';
    userInfoElement.textContent = `Logged in as: ${username}${email}`;

    renderCurrentUserAvatar();
}

async function parseApiError(response) {
    try {
        const data = await response.json();
        return data.message || data.error || 'Request failed';
    } catch {
        return 'Request failed';
    }
}

function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function safeReadJson(response) {
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
        return null;
    }

    try {
        return await response.json();
    } catch {
        return null;
    }
}

async function callAiEndpointWithRetry(url, payload, options = {}) {
    const maxAttempts = options.maxAttempts || 3;
    const retryDelayMs = options.retryDelayMs || 5000;

    let lastResponse = null;
    let lastBody = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const body = await safeReadJson(response);
        lastResponse = response;
        lastBody = body;

        if (response.ok) {
            return { response, body };
        }

        const isWarmup = response.status === 503 || body?.code === 'MODEL_WARMING_UP';
        if (!isWarmup || attempt === maxAttempts) {
            break;
        }

        await wait(retryDelayMs);
    }

    return { response: lastResponse, body: lastBody };
}

function handleUnauthorized(message) {
    alert(message || 'Session expired. Please login again.');
    logout();
}

function setActiveFormatButton(format) {
    const targetButton = document.querySelector(`#formatting-toolbar .format-btn[data-format="${format}"]`);
    if (!targetButton) {
        return;
    }

    targetButton.classList.toggle('active');
}

function clearActiveFormatButtons() {
    const formatButtons = document.querySelectorAll('#formatting-toolbar .format-btn');
    formatButtons.forEach((button) => button.classList.remove('active'));
}

async function createNote() {
    const title = document.getElementById('note-title').value;
    const content = document.getElementById('note-content').value;

    if (!title || !content) {
        alert('Please fill in all fields');
        return;
    }

    try {
        const url = editingNoteId ? `${API_URL}/notes/${editingNoteId}` : `${API_URL}/notes`;
        const method = editingNoteId ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token
            },
            body: JSON.stringify({ title, content, tags: selectedTags })
        });

        if (response.ok) {
            document.getElementById('note-title').value = '';
            document.getElementById('note-content').value = '';
            editingNoteId = null;
            selectedTags = [];
            selectedTagColors = {};
            renderSelectedTags();
            document.getElementById('cancel-btn').style.display = 'none';
            clearActiveFormatButtons();
            getNotes();
            return;
        }

        const errorMessage = await parseApiError(response);
        if (response.status === 401) {
            handleUnauthorized(errorMessage);
            return;
        }
        alert(errorMessage);
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

async function getNotes() {
    try {
        const response = await fetch(`${API_URL}/notes`, {
            headers: { 'Authorization': token }
        });

        if (response.status === 401) {
            const errorMessage = await parseApiError(response);
            handleUnauthorized(errorMessage);
            return;
        }
        
        if (response.ok) {
            const data = await response.json();
            
            // Fix: Make sure data is an array
            const notes = Array.isArray(data) ? data : (data.notes || []);
            
            displayNotes(notes);
            return;
        }

        const errorMessage = await parseApiError(response);
        console.error('Error fetching notes:', errorMessage);
        alert(errorMessage);
        displayNotes([]);
    } catch (error) {
        console.error('Error fetching notes:', error);
        displayNotes([]); // Show empty array on error
    }
}

function displayNotes(notes) {
    const container = document.getElementById('notes-container');
    container.innerHTML = '';

    if (notes.length === 0) {
        container.innerHTML = '<p class="empty-state">No notes yet. Create your first note!</p>';
        return;
    }

    notes.forEach(note => {
        const noteCard = document.createElement('div');
        noteCard.className = 'note-card';
        const noteTags = normalizeNoteTags(note);
        const tagsContent = noteTags.length
            ? noteTags.map((tag) => {
                const pinColor = getDisplayPinColor(tag);
                return `<span class="note-tag"><span class="tag-pin" style="color: ${pinColor};">${TAG_PIN_ICON}</span>#${tag}</span>`;
            }).join('')
            : '<span class="note-no-tags">No tags</span>';
        const noteTagsHtml = `
            <div class="note-tags-row">
                <span class="note-tags-label">Tags:</span>
                <div class="note-tags">${tagsContent}</div>
            </div>
        `;
        const renderedContent = typeof marked !== 'undefined'
            ? marked.parse(note.content || '')
            : (note.content || '');
        const isLongNote = (note.content || '').length > 280;
        noteCard.innerHTML = `
            <h3>${note.title}</h3>
            ${noteTagsHtml}
            <div class="note-content ${isLongNote ? 'collapsed' : ''}">${renderedContent}</div>
            ${isLongNote ? '<button class="note-expand-btn" type="button">Show more</button>' : ''}
            <small>Created: ${new Date(note.createdAt).toLocaleDateString()}</small>
            <div class="note-actions">
                <button class="edit-btn">Edit</button>
                <button class="delete-btn">Delete</button>
            </div>
        `;

        const editBtn = noteCard.querySelector('.edit-btn');
        const deleteBtn = noteCard.querySelector('.delete-btn');
        const expandBtn = noteCard.querySelector('.note-expand-btn');
        const contentEl = noteCard.querySelector('.note-content');

        editBtn.addEventListener('click', () => editNote(note));
        deleteBtn.addEventListener('click', () => deleteNote(note._id));

        if (expandBtn && contentEl) {
            expandBtn.addEventListener('click', () => {
                const isCollapsed = contentEl.classList.toggle('collapsed');
                expandBtn.textContent = isCollapsed ? 'Show more' : 'Show less';
            });
        }

        container.appendChild(noteCard);
    });
}

function editNote(note) {
    editingNoteId = note._id;
    document.getElementById('note-title').value = note.title;
    document.getElementById('note-content').value = note.content;
    selectedTags = normalizeNoteTags(note);
    selectedTagColors = {};
    selectedTags.forEach((tag) => assignPinColor(tag));
    renderSelectedTags();
    document.getElementById('cancel-btn').style.display = 'inline-block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelEdit() {
    editingNoteId = null;
    document.getElementById('note-title').value = '';
    document.getElementById('note-content').value = '';
    selectedTags = [];
    selectedTagColors = {};
    renderSelectedTags();
    document.getElementById('cancel-btn').style.display = 'none';
    clearActiveFormatButtons();
}

async function deleteNote(id) {
    if (!confirm('Are you sure you want to delete this note?')) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/notes/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': token }
        });

        if (response.ok) {
            getNotes();
            return;
        }

        const errorMessage = await parseApiError(response);
        if (response.status === 401) {
            handleUnauthorized(errorMessage);
            return;
        }
        alert(errorMessage);
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

// Markdown Formatting Functions
function formatText(format) {
    setActiveFormatButton(format);

    const textarea = document.getElementById('note-content');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    let formattedText = '';

    switch (format) {
        case 'bold':
            formattedText = `**${selectedText}**`;
            break;
        case 'italic':
            formattedText = `*${selectedText}*`;
            break;
        case 'heading':
            formattedText = `# ${selectedText}`;
            break;
        case 'code':
            formattedText = `\`\`\`\n${selectedText}\n\`\`\``;
            break;
    }

    textarea.value = textarea.value.substring(0, start) + formattedText + textarea.value.substring(end);
    textarea.focus();
}

// Toggle Preview
let previewMode = false;
function togglePreview() {
    const textarea = document.getElementById('note-content');
    const preview = document.getElementById('markdown-preview');
    const previewBtn = document.getElementById('preview-btn');

    previewMode = !previewMode;

    if (previewMode) {
        // Show preview
        textarea.style.display = 'none';
        preview.style.display = 'block';
        preview.innerHTML = marked.parse(textarea.value);
        previewBtn.textContent = 'Edit';
    } else {
        // Show editor
        textarea.style.display = 'block';
        preview.style.display = 'none';
        previewBtn.textContent = 'Preview';
    }
}

// AI Summarization Function
async function summarizeNote() {
    const content = document.getElementById('note-content').value;
    if (!content || content.trim().length < 50) {
        alert('Please write at least 50 characters to summarize.');
        return;
    }
    const summaryBtn = document.getElementById('summarize-btn');
    const originalText = summaryBtn.textContent;
    summaryBtn.textContent = '⏳ Summarizing...';
    summaryBtn.disabled = true;

    try {
        const { response, body } = await callAiEndpointWithRetry(
            `${API_URL}/notes/summarize`,
            { content }
        );

        if (response.ok) {
            const summaryText = body?.summary || 'No summary generated.';
            document.getElementById('ai-summary').style.display = 'block';
            document.getElementById('summary-text').textContent = summaryText;

            const applySummaryBtn = document.getElementById('apply-summary-btn');
            if (applySummaryBtn) {
                applySummaryBtn.style.display = summaryText && summaryText !== 'No summary generated.' ? 'inline-block' : 'none';
            }
        } else {
            const errorMessage = body?.error || body?.message || 'Failed to generate summary. Please try again.';
            alert(errorMessage);
        }
    } catch (error) {
        alert('Error: ' + error.message);
    } finally {
        summaryBtn.textContent = originalText;
        summaryBtn.disabled = false;
    }
}

function applySummaryToNote() {
    const summaryTextElement = document.getElementById('summary-text');
    const noteContentElement = document.getElementById('note-content');

    if (!summaryTextElement || !noteContentElement) {
        return;
    }

    const summary = (summaryTextElement.textContent || '').trim();
    if (!summary || summary === 'No summary generated.') {
        alert('No summary available to apply.');
        return;
    }

    const confirmed = confirm('Replace your full note content with the AI summary?');
    if (!confirmed) {
        return;
    }

    noteContentElement.value = summary;

    if (previewMode) {
        const preview = document.getElementById('markdown-preview');
        if (preview && typeof marked !== 'undefined') {
            preview.innerHTML = marked.parse(summary);
        }
    }

    noteContentElement.focus();
}

// AI Tag Generation Function - COMPLETE REWRITE
async function generateTags() {
    console.log('🏷️ generateTags() function called!'); // DEBUG
    
    const titleElement = document.getElementById('note-title');
    const contentElement = document.getElementById('note-content');
    
    if (!titleElement || !contentElement) {
        console.error('❌ Could not find note-title or note-content elements!');
        alert('Error: Note fields not found!');
        return;
    }
    
    const title = titleElement.value || '';
    const content = contentElement.value || '';
    
    console.log('Title:', title);
    console.log('Content length:', content.length);
    
    if (!content || content.trim().length < 30) {
        alert('Please write at least 30 characters to generate tags.');
        return;
    }
    
    const tagsBtn = document.getElementById('tags-btn');
    if (!tagsBtn) {
        console.error('❌ Could not find tags-btn element!');
        return;
    }
    
    const originalText = tagsBtn.textContent;
    tagsBtn.textContent = '⏳ Generating...';
    tagsBtn.disabled = true;
    
    console.log('📤 Sending request to:', `${API_URL}/notes/generate-tags`);
    
    try {
        const { response, body } = await callAiEndpointWithRetry(
            `${API_URL}/notes/generate-tags`,
            {
                title: title,
                content: content
            }
        );
        
        console.log('Response status:', response.status);
        
        if (response.ok) {
            console.log('✅ Tags received:', body);
            displayTags(body?.tags || []);
        } else {
            console.error('❌ Error response:', body);
            alert('Failed to generate tags: ' + (body?.error || body?.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('❌ Fetch error:', error);
        alert('Network error: ' + error.message);
    } finally {
        tagsBtn.textContent = originalText;
        tagsBtn.disabled = false;
    }
}

// Display Tags Function
function displayTags(tags) {
    const tagsContainer = document.getElementById('tags-container');
    const aiTagsDiv = document.getElementById('ai-tags');

    if (!tagsContainer || !aiTagsDiv) {
        return;
    }

    aiTagsDiv.style.display = 'block';
    tagsContainer.innerHTML = '';

    if (!tags || tags.length === 0) {
        tagsContainer.innerHTML = '<p>No relevant tags found.</p>';
        renderSelectedTags();
        return;
    }

    tags.forEach(tag => {
        const tagBtn = document.createElement('button');
        tagBtn.className = 'tag-badge selectable';
        tagBtn.textContent = tag;
        if (selectedTags.includes(tag)) {
            tagBtn.classList.add('selected');
        }

        tagBtn.addEventListener('click', () => {
            toggleSelectedTag(tag);
            tagBtn.classList.toggle('selected', selectedTags.includes(tag));
        });

        tagsContainer.appendChild(tagBtn);
    });

    renderSelectedTags();
}

function toggleSelectedTag(tag) {
    if (!tag) {
        return;
    }

    if (selectedTags.includes(tag)) {
        selectedTags = selectedTags.filter((selectedTag) => selectedTag !== tag);
        delete selectedTagColors[tag];
    } else {
        selectedTags.push(tag);
        assignPinColor(tag);
    }

    renderSelectedTags();
}

function renderSelectedTags() {
    const selectedTagsWrap = document.getElementById('selected-tags-wrap');
    const selectedTagsContainer = document.getElementById('selected-tags-container');

    if (!selectedTagsWrap || !selectedTagsContainer) {
        return;
    }

    selectedTagsContainer.innerHTML = '';

    if (!selectedTags.length) {
        selectedTagsWrap.style.display = 'none';
        syncSuggestedTagSelections();
        return;
    }

    selectedTagsWrap.style.display = 'block';

    selectedTags.forEach((tag) => {
        const badge = document.createElement('button');
        badge.className = 'selected-tag-badge';
        badge.type = 'button';
        const pinColor = selectedTagColors[tag] || assignPinColor(tag);
        badge.innerHTML = `<span class="tag-pin" style="color: ${pinColor};">${TAG_PIN_ICON}</span><span>#${tag}</span><span class="tag-remove">✕</span>`;
        badge.title = `Remove ${tag}`;
        badge.addEventListener('click', () => {
            selectedTags = selectedTags.filter((selectedTag) => selectedTag !== tag);
            delete selectedTagColors[tag];
            renderSelectedTags();
        });
        selectedTagsContainer.appendChild(badge);
    });

    const clearAllBtn = document.createElement('button');
    clearAllBtn.type = 'button';
    clearAllBtn.className = 'clear-tags-btn';
    clearAllBtn.textContent = 'Clear all';
    clearAllBtn.addEventListener('click', clearSelectedTags);
    selectedTagsContainer.appendChild(clearAllBtn);

    syncSuggestedTagSelections();
}

function syncSuggestedTagSelections() {
    const suggestedTagButtons = document.querySelectorAll('#tags-container .tag-badge.selectable');
    suggestedTagButtons.forEach((button) => {
        const tagValue = (button.textContent || '').trim();
        button.classList.toggle('selected', selectedTags.includes(tagValue));
    });
}

function clearSelectedTags() {
    selectedTags = [];
    selectedTagColors = {};
    renderSelectedTags();
}

function assignPinColor(tag) {
    if (selectedTagColors[tag]) {
        return selectedTagColors[tag];
    }

    const color = TAG_PIN_COLORS[nextPinColorIndex % TAG_PIN_COLORS.length];
    nextPinColorIndex += 1;
    selectedTagColors[tag] = color;
    return color;
}

function getDisplayPinColor(tag) {
    let hash = 0;
    for (let i = 0; i < tag.length; i++) {
        hash = (hash << 5) - hash + tag.charCodeAt(i);
        hash |= 0;
    }

    const index = Math.abs(hash) % TAG_PIN_COLORS.length;
    return TAG_PIN_COLORS[index];
}

function normalizeNoteTags(note) {
    if (!note) {
        return [];
    }

    const rawTags = note.tags ?? note.tag ?? [];

    if (Array.isArray(rawTags)) {
        return rawTags
            .map((tag) => String(tag).trim())
            .filter(Boolean);
    }

    if (typeof rawTags === 'string') {
        return rawTags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean);
    }

    return [];
}

async function extractActionItems() {
    const title = document.getElementById('note-title').value || '';
    const content = document.getElementById('note-content').value;

    if (!content || content.trim().length < 30) {
        alert('Please write at least 30 characters to extract action items.');
        return;
    }

    const actionsBtn = document.getElementById('actions-btn');
    const originalText = actionsBtn.textContent;
    actionsBtn.textContent = '⏳ Extracting...';
    actionsBtn.disabled = true;

    try {
        const { response, body } = await callAiEndpointWithRetry(
            `${API_URL}/notes/extract-actions`,
            { title, content }
        );

        if (response.ok) {
            displayActionItems(body?.actions || []);
        } else {
            alert('Failed to extract action items: ' + (body?.error || body?.message || 'Unknown error'));
        }
    } catch (error) {
        alert('Error: ' + error.message);
    } finally {
        actionsBtn.textContent = originalText;
        actionsBtn.disabled = false;
    }
}

function displayActionItems(actions) {
    const actionsSection = document.getElementById('ai-actions');
    const actionsList = document.getElementById('actions-list');

    actionsSection.style.display = 'block';
    actionsList.innerHTML = '';

    if (!actions || actions.length === 0) {
        const li = document.createElement('li');
        li.textContent = 'No clear action items found.';
        actionsList.appendChild(li);
        return;
    }

    const priorityOrder = { high: 0, medium: 1, low: 2, none: 3 };
    const sortedActions = [...actions].sort((a, b) => {
        const aMatch = String(a || '').trim().match(/^(High|Medium|Low)\s*:/i);
        const bMatch = String(b || '').trim().match(/^(High|Medium|Low)\s*:/i);
        const aPriority = aMatch ? aMatch[1].toLowerCase() : 'none';
        const bPriority = bMatch ? bMatch[1].toLowerCase() : 'none';

        return priorityOrder[aPriority] - priorityOrder[bPriority];
    });

    sortedActions.forEach(action => {
        const li = document.createElement('li');
        const rawAction = String(action || '').trim();
        const priorityMatch = rawAction.match(/^(High|Medium|Low)\s*:\s*(.+)$/i);

        if (priorityMatch) {
            const priority = priorityMatch[1].toLowerCase();
            const actionText = priorityMatch[2];

            const priorityBadge = document.createElement('span');
            priorityBadge.className = `action-priority ${priority}`;
            priorityBadge.textContent = priorityMatch[1];

            const actionTextSpan = document.createElement('span');
            actionTextSpan.className = 'action-text';
            actionTextSpan.textContent = actionText;

            li.appendChild(priorityBadge);
            li.appendChild(actionTextSpan);
        } else {
            li.textContent = rawAction;
        }

        actionsList.appendChild(li);
    });
}

