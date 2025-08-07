/**
 * LeadFlow - HSR Motors Lead Management System
 * 
 * Expected Java Spring Boot Middleware Endpoints:
 * GET    /api/leads               → list of leads
 * GET    /api/leads/{id}          → single lead
 * POST   /api/leads               → create lead
 * PUT    /api/leads/{id}          → update lead
 * GET    /api/metrics/dashboard   → dashboard metrics
 */

class LeadFlowApp {
    constructor() {
        this.currentRoute = '';
        this.leads = [];
        this.metrics = {};
        this.currentStep = 1;
        this.searchTerm = '';
        this.activeFilters = {
            status: [],
            source: [],
            minBudget: '',
            maxBudget: ''
        };

        // Chart instances
        this.statusChart = null;
        this.sourceChart = null;

        // Sample fallback data
        this.sampleData = {
            "sampleLeads": [
                {"id":"L001","name":"Rajesh Kumar","phone":"+91 9876543210","email":"rajesh.kumar@email.com","source":"Website","vehicle_interest":"Honda City","budget_range":"₹12-15 Lakhs","status":"New","assigned_to":"Priya Sharma","created_date":"2025-08-07","last_contact":"2025-08-07","priority":"High","notes":"Interested in automatic transmission, looking for immediate purchase"},
                {"id":"L002","name":"Anjali Patel","phone":"+91 9988776655","email":"anjali.patel@email.com","source":"Facebook","vehicle_interest":"Maruti Swift","budget_range":"₹6-8 Lakhs","status":"Contacted","assigned_to":"Rahul Singh","created_date":"2025-08-05","last_contact":"2025-08-06","priority":"Medium","notes":"First-time car buyer, needs financing options explained"},
                {"id":"L003","name":"Vikram Reddy","phone":"+91 9123456789","email":"vikram.reddy@email.com","source":"Walk-in","vehicle_interest":"Toyota Fortuner","budget_range":"₹35-40 Lakhs","status":"Test Drive Scheduled","assigned_to":"Priya Sharma","created_date":"2025-08-03","last_contact":"2025-08-06","priority":"High","notes":"Upgrading from sedan, test drive scheduled for tomorrow"},
                {"id":"L004","name":"Priyanka Singh","phone":"+91 9234567890","email":"priyanka.singh@email.com","source":"Google Ads","vehicle_interest":"Hyundai Creta","budget_range":"₹15-20 Lakhs","status":"Qualified","assigned_to":"Amit Gupta","created_date":"2025-08-02","last_contact":"2025-08-05","priority":"High","notes":"Ready to purchase, comparing with competitor"}
            ],
            "dashboardMetrics": {
                "total_leads": 127,
                "new_leads_today": 8,
                "conversion_rate": 23.5,
                "leads_by_status": {"New":15,"Contacted":23,"Qualified":18,"Test Drive Scheduled":12,"Proposal Sent":8,"Sold":31,"Not Interested":20},
                "leads_by_source": {"Website":45,"Facebook":32,"Google Ads":28,"Walk-in":15,"Referral":7},
                "top_performers": [
                    {"name":"S Manoj Kumar","leads_closed":12,"conversion_rate":28},
                    {"name":"Rahul Singh","leads_closed":9,"conversion_rate":22},
                    {"name":"Amit Gupta","leads_closed":8,"conversion_rate":19}
                ]
            }
        };

        this.init();
    }

    async init() {
        await this.loadInitialData();
        this.setupRouter();
        this.setupEventListeners();
        this.handleInitialRoute();
    }

    setupRouter() {
        window.addEventListener('hashchange', () => this.handleRoute());
        window.addEventListener('popstate', () => this.handleRoute());
    }

    setupEventListeners() {
        // Navigation links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const route = e.target.dataset.route;
                this.navigate(route);
            });
        });

        // New Lead Modal open and close
        document.getElementById('new-lead-btn').addEventListener('click', () => {
            this.showNewLeadModal();
        });

        document.querySelector('.modal-close').addEventListener('click', () => {
            this.hideNewLeadModal();
        });

        // Form multi-step navigation
        document.getElementById('next-step').addEventListener('click', () => {
            this.nextStep();
        });

        document.getElementById('prev-step').addEventListener('click', () => {
            this.prevStep();
        });

        // Form submission
        document.getElementById('new-lead-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.submitNewLead();
        });

        // Modal backdrop click closes modal
        document.getElementById('new-lead-modal').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                this.hideNewLeadModal();
            }
        });
    }

    async loadInitialData() {
        try {
            const [leadsResponse, metricsResponse] = await Promise.all([
                this.apiCall('/api/leads'),
                this.apiCall('/api/metrics/dashboard')
            ]);
            this.leads = leadsResponse;
            this.metrics = metricsResponse;
        } catch (error) {
            // Use sample data if API fails
            this.leads = this.sampleData.sampleLeads;
            this.metrics = this.sampleData.dashboardMetrics;
        }
    }

    async apiCall(endpoint, options = {}) {
        const baseUrl = window.location.hostname === 'localhost' ? 'http://localhost:8080' : '';
        const response = await fetch(`${baseUrl}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    }

    handleInitialRoute() {
        if (!window.location.hash) {
            window.location.hash = '#/dashboard';
        }
        this.handleRoute();
    }

    handleRoute() {
        const hash = window.location.hash.slice(1) || '/dashboard';
        const [, route, id] = hash.split('/');
        this.currentRoute = route;
        this.updateActiveNavLink(route);

        switch (route) {
            case 'dashboard':
                this.renderDashboard();
                break;
            case 'leads':
                if (id) {
                    this.renderLeadDetails(id);
                } else {
                    this.renderLeadListing();
                }
                break;
            default:
                this.renderDashboard();
        }
    }

    navigate(route, id = '') {
        const path = id ? `#/${route}/${id}` : `#/${route}`;
        window.location.hash = path;
    }

    updateActiveNavLink(route) {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.dataset.route === route) {
                link.classList.add('active');
            }
        });
    }

    renderDashboard() {
        const content = `
            <div class="dashboard">
                <div class="dashboard-header">
                    <h1>Dashboard</h1>
                    <p>Welcome back! Here's what's happening with your leads today.</p>
                </div>

                <div class="metrics-grid">
                    <div class="metric-card">
                        <div class="metric-value">${this.metrics.total_leads}</div>
                        <div class="metric-label">Total Leads</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value">${this.metrics.new_leads_today}</div>
                        <div class="metric-label">New Today</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value">${this.metrics.conversion_rate}%</div>
                        <div class="metric-label">Conversion Rate</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value">${this.leads.filter(l => l.status === 'Test Drive Scheduled').length}</div>
                        <div class="metric-label">Test Drives Scheduled</div>
                    </div>
                </div>

                <div class="charts-grid">
                    <div class="chart-card">
                        <h3>Leads by Status</h3>
                        <div class="chart-container">
                            <canvas id="status-chart"></canvas>
                        </div>
                    </div>
                    <div class="chart-card">
                        <h3>Leads by Source</h3>
                        <div class="chart-container">
                            <canvas id="source-chart"></canvas>
                        </div>
                    </div>
                </div>

                <div class="leaderboard">
                    <h3>Top Performers</h3>
                    <table class="leaderboard-table">
                        <thead>
                            <tr>
                                <th>Sales Rep</th>
                                <th>Leads Closed</th>
                                <th>Conversion Rate</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${this.metrics.top_performers.map(performer => `
                                <tr>
                                    <td>${performer.name}</td>
                                    <td>${performer.leads_closed}</td>
                                    <td>${performer.conversion_rate}%</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        document.getElementById('app-content').innerHTML = content;
        setTimeout(() => this.renderCharts(), 100);
    }

    renderCharts() {
        // Destroy previous charts if exist
        if (this.statusChart) {
            this.statusChart.destroy();
            this.statusChart = null;
        }
        if (this.sourceChart) {
            this.sourceChart.destroy();
            this.sourceChart = null;
        }

        const statusCtx = document.getElementById('status-chart');
        if (statusCtx && this.metrics.leads_by_status) {
            this.statusChart = new Chart(statusCtx, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(this.metrics.leads_by_status),
                    datasets: [{
                        data: Object.values(this.metrics.leads_by_status),
                        backgroundColor: ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F', '#DB4545', '#D2BA4C', '#964325', '#944454', '#13343B']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom' }
                    }
                }
            });
        }

        const sourceCtx = document.getElementById('source-chart');
        if (sourceCtx && this.metrics.leads_by_source) {
            this.sourceChart = new Chart(sourceCtx, {
                type: 'bar',
                data: {
                    labels: Object.keys(this.metrics.leads_by_source),
                    datasets: [{
                        label: 'Leads',
                        data: Object.values(this.metrics.leads_by_source),
                        backgroundColor: ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        y: { beginAtZero: true }
                    }
                }
            });
        }
    }

    renderLeadListing() {
        const content = `
            <div class="leads-container">
                <div class="leads-filters">
                    <div class="filter-section">
                        <h4>Search</h4>
                        <div class="search-box">
                            <span class="search-icon">🔍</span>
                            <input type="text" class="form-control" id="search-input" placeholder="Search leads..." value="${this.searchTerm}">
                        </div>
                    </div>

                    <div class="filter-section">
                        <h4>Status</h4>
                        <div class="filter-chips">
                            ${['New', 'Contacted', 'Qualified', 'Test Drive Scheduled', 'Proposal Sent', 'Sold', 'Not Interested'].map(status => `
                                <div class="chip ${this.activeFilters.status.includes(status) ? 'active' : ''}" data-filter="status" data-value="${status}">
                                    ${status}
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <div class="filter-section">
                        <h4>Source</h4>
                        ${['Website', 'Facebook', 'Google Ads', 'Walk-in', 'Referral'].map(source => `
                            <label class="form-group" style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                                <input type="checkbox" ${this.activeFilters.source.includes(source) ? 'checked' : ''} data-filter="source" data-value="${source}">
                                ${source}
                            </label>
                        `).join('')}
                    </div>
                </div>

                <div class="leads-main">
                    <div class="leads-header">
                        <h3>All Leads (${this.getFilteredLeads().length})</h3>
                        <button class="btn btn--primary" id="refresh-leads">
                            🔄 Refresh
                        </button>
                    </div>
                    <table class="leads-table">
                        <thead>
                            <tr>
                                <th data-sort="name">Name ↕</th>
                                <th data-sort="phone">Phone</th>
                                <th data-sort="source">Source ↕</th>
                                <th data-sort="vehicle_interest">Vehicle ↕</th>
                                <th data-sort="status">Status ↕</th>
                                <th data-sort="priority">Priority ↕</th>
                                <th data-sort="last_contact">Last Contact ↕</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${this.renderLeadsTableRows()}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        document.getElementById('app-content').innerHTML = content;
        setTimeout(() => this.setupLeadListingEvents(), 50);
    }

    setupLeadListingEvents() {
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            let searchTimeout;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    this.searchTerm = e.target.value;
                    this.updateLeadsTable();
                }, 300);
            });
        }

        document.querySelectorAll('.chip').forEach(chip => {
            chip.addEventListener('click', (e) => {
                const filter = e.target.dataset.filter;
                const value = e.target.dataset.value;
                this.toggleFilter(filter, value);
                e.target.classList.toggle('active');
                this.updateLeadsTable();
            });
        });

        document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const filter = e.target.dataset.filter;
                const value = e.target.dataset.value;
                this.toggleFilter(filter, value);
                this.updateLeadsTable();
            });
        });

        document.querySelectorAll('th[data-sort]').forEach(th => {
            th.addEventListener('click', (e) => {
                const sortBy = e.target.dataset.sort;
                this.sortLeads(sortBy);
                this.updateLeadsTable();
            });
        });

        this.setupRowClickEvents();

        const refreshBtn = document.getElementById('refresh-leads');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.refreshLeads());
        }
    }

    setupRowClickEvents() {
        document.querySelectorAll('.leads-table tbody tr').forEach(row => {
            row.addEventListener('click', (e) => {
                const leadId = e.currentTarget.dataset.leadId;
                this.navigate('leads', leadId);
            });
        });
    }

    toggleFilter(type, value) {
        if (!this.activeFilters[type].includes(value)) {
            this.activeFilters[type].push(value);
        } else {
            this.activeFilters[type] = this.activeFilters[type].filter(v => v !== value);
        }
    }

    getFilteredLeads() {
        let filtered = [...this.leads];

        if (this.searchTerm) {
            const term = this.searchTerm.toLowerCase();
            filtered = filtered.filter(lead => 
                lead.name.toLowerCase().includes(term) ||
                lead.phone.includes(term) ||
                lead.email.toLowerCase().includes(term) ||
                lead.vehicle_interest.toLowerCase().includes(term)
            );
        }

        if (this.activeFilters.status.length > 0) {
            filtered = filtered.filter(lead => this.activeFilters.status.includes(lead.status));
        }

        if (this.activeFilters.source.length > 0) {
            filtered = filtered.filter(lead => this.activeFilters.source.includes(lead.source));
        }

        return filtered;
    }

    renderLeadsTableRows() {
        return this.getFilteredLeads().map(lead => `
            <tr data-lead-id="${lead.id}">
                <td>${lead.name}</td>
                <td>${lead.phone}</td>
                <td>${lead.source}</td>
                <td>${lead.vehicle_interest}</td>
                <td><span class="status status--${this.getStatusClass(lead.status)}">${lead.status}</span></td>
                <td class="priority-${lead.priority.toLowerCase()}">${lead.priority}</td>
                <td>${this.formatDate(lead.last_contact)}</td>
            </tr>
        `).join('');
    }

    updateLeadsTable() {
        const tbody = document.querySelector('.leads-table tbody');
        if (tbody) {
            tbody.innerHTML = this.renderLeadsTableRows();
            this.setupRowClickEvents();
        }
        const countElement = document.querySelector('.leads-header h3');
        if (countElement) {
            countElement.textContent = `All Leads (${this.getFilteredLeads().length})`;
        }
    }

    async refreshLeads() {
        try {
            const leads = await this.apiCall('/api/leads');
            this.leads = leads;
            this.updateLeadsTable();
            this.showToast('Leads refreshed successfully!', 'success');
        } catch (error) {
            this.showToast('Failed to refresh leads', 'error');
        }
    }

    renderLeadDetails(leadId) {
        const lead = this.leads.find(l => l.id === leadId);
        if (!lead) {
            this.navigate('leads');
            return;
        }

        const suggestions = this.getLeadSuggestions(lead);

        const content = `
            <div class="lead-details">
                <div class="lead-info-card">
                    <div class="lead-header">
                        <div>
                            <h2 class="lead-name">${lead.name}</h2>
                            <p>ID: ${lead.id} • Created: ${this.formatDate(lead.created_date)}</p>
                        </div>
                        <select class="form-control" id="status-select" style="width: auto;">
                            ${['New', 'Contacted', 'Qualified', 'Test Drive Scheduled', 'Proposal Sent', 'Sold', 'Not Interested'].map(status => `
                                <option value="${status}" ${lead.status === status ? 'selected' : ''}>${status}</option>
                            `).join('')}
                        </select>
                    </div>

                    ${suggestions ? `<div class="status status--info" style="margin-bottom: 16px;">${suggestions}</div>` : ''}

                    <div class="contact-info">
                        <div class="contact-item"><span>📞</span><span>${lead.phone}</span></div>
                        <div class="contact-item"><span>✉️</span><span>${lead.email}</span></div>
                        <div class="contact-item"><span>🚗</span><span>${lead.vehicle_interest}</span></div>
                        <div class="contact-item"><span>💰</span><span>${lead.budget_range}</span></div>
                        <div class="contact-item"><span>📍</span><span>Source: ${lead.source}</span></div>
                        <div class="contact-item"><span>👤</span><span>Assigned to: ${lead.assigned_to}</span></div>
                    </div>

                    <div class="contact-actions">
                        <a href="tel:${lead.phone}" class="action-btn">📞 Call</a>
                        <a href="mailto:${lead.email}" class="action-btn">✉️ Email</a>
                        <a href="https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}" target="_blank" class="action-btn">📱 WhatsApp</a>
                        <button class="action-btn" id="schedule-test-drive">📅 Schedule Test Drive</button>
                    </div>

                    <div class="lead-priority">
                        <strong>Priority: <span class="priority-${lead.priority.toLowerCase()}">${lead.priority}</span></strong>
                    </div>
                </div>

                <div class="timeline">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                        <h3>Timeline</h3>
                        <button class="btn btn--secondary btn--sm" id="add-note-btn">+ Add Note</button>
                    </div>
                    <div id="timeline-content">
                        ${this.renderTimeline(lead)}
                    </div>
                </div>
            </div>
        `;

        document.getElementById('app-content').innerHTML = content;
        setTimeout(() => this.setupLeadDetailsEvents(lead), 50);
    }

    setupLeadDetailsEvents(lead) {
        const statusSelect = document.getElementById('status-select');
        if (statusSelect) {
            statusSelect.addEventListener('change', async (e) => {
                const newStatus = e.target.value;
                await this.updateLeadStatus(lead.id, newStatus);
            });
        }

        const scheduleBtn = document.getElementById('schedule-test-drive');
        if (scheduleBtn) {
            scheduleBtn.addEventListener('click', () => {
                this.scheduleTestDrive(lead);
            });
        }

        const addNoteBtn = document.getElementById('add-note-btn');
        if (addNoteBtn) {
            addNoteBtn.addEventListener('click', () => {
                this.addNote(lead);
            });
        }
    }

    async updateLeadStatus(leadId, newStatus) {
        try {
            const lead = this.leads.find(l => l.id === leadId);
            if (lead) {
                lead.status = newStatus;
                lead.last_contact = new Date().toISOString().split('T')[0];

                // Uncomment below for real API call
                // await this.apiCall(`/api/leads/${leadId}`, {
                //     method: 'PUT',
                //     body: JSON.stringify(lead)
                // });

                this.showToast('Lead status updated successfully!', 'success');
                this.renderLeadDetails(leadId);
            }
        } catch (error) {
            this.showToast('Failed to update lead status', 'error');
        }
    }

    scheduleTestDrive(lead) {
        const datetime = prompt('Enter test drive date and time (YYYY-MM-DD HH:MM):');
        if (datetime) {
            const note = `Test drive scheduled for ${datetime}`;
            lead.notes += `\n${new Date().toISOString().split('T')[0]}: ${note}`;
            lead.last_contact = new Date().toISOString().split('T')[0];
            this.showToast('Test drive scheduled!', 'success');
            this.renderLeadDetails(lead.id);
        }
    }

    addNote(lead) {
        const note = prompt('Enter note:');
        if (note) {
            lead.notes += `\n${new Date().toISOString().split('T')[0]}: ${note}`;
            lead.last_contact = new Date().toISOString().split('T')[0];
            this.showToast('Note added!', 'success');
            this.renderLeadDetails(lead.id);
        }
    }

    renderTimeline(lead) {
        const notes = lead.notes.split('\n').filter(n => n.trim());
        return notes.map(note => {
            const [date, ...content] = note.split(': ');
            return `
                <div class="timeline-item">
                    <div class="timeline-date">${this.formatDate(date) || 'Today'}</div>
                    <div class="timeline-content">${content.join(': ') || note}</div>
                </div>
            `;
        }).join('');
    }

    getLeadSuggestions(lead) {
        const lastContact = new Date(lead.last_contact);
        const daysSinceContact = Math.floor((new Date() - lastContact) / (1000 * 60 * 60 * 24));

        if (daysSinceContact > 3 && lead.status !== 'Sold' && lead.status !== 'Not Interested') {
            return `💡 Suggestion: It's been ${daysSinceContact} days since last contact. Consider following up!`;
        }

        if (lead.status === 'New') {
            return '💡 Suggestion: New lead! Make initial contact to qualify interest.';
        }

        if (lead.status === 'Qualified' && !lead.notes.toLowerCase().includes('test drive')) {
            return '💡 Suggestion: Qualified lead ready for test drive scheduling.';
        }

        return null;
    }

    showNewLeadModal() {
        const modal = document.getElementById('new-lead-modal');
        if (modal) {
            modal.classList.remove('hidden');
            this.currentStep = 1;
            this.updateFormStep();

            setTimeout(() => {
                const budgetSelect = document.querySelector('select[name="budget_range"]');
                if (budgetSelect) {
                    budgetSelect.addEventListener('change', () => {
                        this.updateLeadScore();
                    });
                }
            }, 50);
        }
    }

    hideNewLeadModal() {
        const modal = document.getElementById('new-lead-modal');
        const form = document.getElementById('new-lead-form');
        if (modal && form) {
            modal.classList.add('hidden');
            form.reset();
            this.currentStep = 1;
            this.updateFormStep();
        }
    }

    nextStep() {
        if (this.validateCurrentStep()) {
            this.currentStep++;
            this.updateFormStep();
            if (this.currentStep === 3) {
                this.updateLeadScore();
            }
        }
    }

    prevStep() {
        this.currentStep--;
        this.updateFormStep();
    }

    updateFormStep() {
        document.querySelectorAll('.form-step').forEach((step, index) => {
            step.classList.toggle('active', index + 1 === this.currentStep);
        });

        const prevBtn = document.getElementById('prev-step');
        const nextBtn = document.getElementById('next-step');
        const submitBtn = document.getElementById('submit-lead');

        if (prevBtn) prevBtn.style.display = this.currentStep === 1 ? 'none' : 'inline-flex';
        if (nextBtn) nextBtn.style.display = this.currentStep === 3 ? 'none' : 'inline-flex';
        if (submitBtn) submitBtn.classList.toggle('hidden', this.currentStep !== 3);
    }

    validateCurrentStep() {
        const currentStepElement = document.querySelector(`.form-step[data-step="${this.currentStep}"]`);
        if (!currentStepElement) return false;

        const requiredFields = currentStepElement.querySelectorAll('[required]');

        for (let field of requiredFields) {
            if (!field.value.trim()) {
                const label = field.previousElementSibling;
                const fieldName = label ? label.textContent : 'required field';
                this.showToast(`Please fill in ${fieldName}`, 'error');
                return false;
            }
        }

        return true;
    }

    updateLeadScore() {
        const budgetSelect = document.querySelector('select[name="budget_range"]');
        const scorePreview = document.getElementById('score-preview');
        if (!budgetSelect || !scorePreview) return;

        const budgetRange = budgetSelect.value;
        let score = 'Medium';

        if (budgetRange.includes('25+') || budgetRange.includes('35-40')) {
            score = 'High';
        } else if (budgetRange.includes('5-8') || budgetRange.includes('6-8')) {
            score = 'Low';
        }

        scorePreview.textContent = score;
    }

    async submitNewLead() {
        if (!this.validateCurrentStep()) return;

        const formData = new FormData(document.getElementById('new-lead-form'));
        const leadData = {
            id: 'L' + String(Date.now()).slice(-3),
            name: formData.get('name'),
            phone: formData.get('phone'),
            email: formData.get('email'),
            source: formData.get('source'),
            vehicle_interest: formData.get('vehicle_interest'),
            budget_range: formData.get('budget_range'),
            status: 'New',
            assigned_to: formData.get('assigned_to') || 'Priya Sharma',
            created_date: new Date().toISOString().split('T')[0],
            last_contact: new Date().toISOString().split('T')[0],
            priority: this.calculatePriority(formData.get('budget_range')),
            notes: formData.get('notes') || 'Lead created via web form'
        };

        try {
            // Uncomment for real API call:
            // await this.apiCall('/api/leads', {
            //     method: 'POST',
            //     body: JSON.stringify(leadData)
            // });

            this.leads.unshift(leadData);
            this.hideNewLeadModal();
            this.showToast('New lead created successfully!', 'success');
            this.navigate('leads', leadData.id);
        } catch (error) {
            this.showToast('Failed to create lead', 'error');
        }
    }

    calculatePriority(budgetRange) {
        if (budgetRange.includes('25+') || budgetRange.includes('35-40')) {
            return 'High';
        } else if (budgetRange.includes('5-8') || budgetRange.includes('6-8')) {
            return 'Low';
        }
        return 'Medium';
    }

    getStatusClass(status) {
        const statusMap = {
            'New': 'info',
            'Contacted': 'warning',
            'Qualified': 'success',
            'Test Drive Scheduled': 'success',
            'Proposal Sent': 'warning',
            'Sold': 'success',
            'Not Interested': 'error'
        };
        return statusMap[status] || 'info';
    }

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    sortLeads(sortBy) {
        this.leads.sort((a, b) => {
            if (sortBy === 'name' || sortBy === 'source' || sortBy === 'vehicle_interest' || sortBy === 'status') {
                return a[sortBy].localeCompare(b[sortBy]);
            }
            if (sortBy === 'last_contact' || sortBy === 'created_date') {
                return new Date(b[sortBy]) - new Date(a[sortBy]);
            }
            return 0;
        });
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;

        const container = document.getElementById('toast-container');
        if (container) {
            container.appendChild(toast);

            setTimeout(() => {
                if (toast.parentNode) {
                    toast.remove();
                }
            }, 3000);
        }
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.leadFlowApp = new LeadFlowApp();

    // Auto-refresh leads every 60 seconds when on leads screen
    setInterval(() => {
        if (window.leadFlowApp && window.leadFlowApp.currentRoute === 'leads') {
            window.leadFlowApp.refreshLeads();
        }
    }, 60000);
});