// Toggle Form Visibility
function toggleForm(formId) {
    const form = document.getElementById(formId);
    if (form.classList.contains('form-hidden')) {
        form.classList.remove('form-hidden');
        form.classList.add('form-visible');
    } else {
        form.classList.remove('form-visible');
        form.classList.add('form-hidden');
    }
}

// Books Management Functions
function addBook(event) {
    event.preventDefault();
    const title = document.getElementById('bookTitle').value;
    const author = document.getElementById('bookAuthor').value;
    const isbn = document.getElementById('bookISBN').value;
    const genre = document.getElementById('bookGenre').value;
    const publisher = document.getElementById('bookPublisher').value;
    const copies = parseInt(document.getElementById('bookCopies').value || '1', 10);

    fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, author, isbn, genre, publisher, total_copies: copies })
    }).then(r => r.json()).then(book => {
        // Reset form and refresh list
        document.getElementById('addBookForm').reset();
        toggleForm('bookForm');
        loadBooks();
        alert('Book added successfully');
    }).catch(err => {
        console.error(err);
        alert('Failed to add book');
    });
}

function searchBooks() {
    const input = document.getElementById('searchInput').value.toLowerCase();
    const table = document.getElementById('booksTable');
    const rows = table.getElementsByTagName('tbody')[0].getElementsByTagName('tr');

    for (let i = 0; i < rows.length; i++) {
        const cells = rows[i].getElementsByTagName('td');
        let found = false;

        for (let j = 0; j < cells.length; j++) {
            if (cells[j].innerText.toLowerCase().includes(input)) {
                found = true;
                break;
            }
        }

        rows[i].style.display = found ? '' : 'none';
    }
}

function viewBook(bookId) {
    fetch(`/api/books/${bookId}`).then(r => r.json()).then(book => {
        alert(`Title: ${book.title}\nAuthor: ${book.author}\nISBN: ${book.isbn}\nGenre: ${book.genre}\nPublisher: ${book.publisher}\nAvailable: ${book.available_copies}/${book.total_copies}`);
    }).catch(() => alert('Failed to load book'));
}

function editBook(bookId) {
    const title = prompt('New title (leave blank to keep current)');
    if (title === null) return;
    // For brevity only updating title in this simple edit flow
    fetch(`/api/books/${bookId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
    }).then(r => r.json()).then(() => { loadBooks(); alert('Book updated'); }).catch(() => alert('Update failed'));
}

function deleteBook(bookId) {
    if (confirm(`Are you sure you want to delete Book ID: ${bookId}?`)) {
        fetch(`/api/books/${bookId}`, { method: 'DELETE' }).then(() => { loadBooks(); alert('Book deleted'); }).catch(() => alert('Delete failed'));
    }
}

// Load books from API and populate table
function loadBooks() {
    const tbody = document.querySelector('#booksTable tbody');
    fetch('/api/books').then(r => r.json()).then(books => {
        tbody.innerHTML = '';
        books.forEach(b => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${b.id}</td>
                <td>${b.title}</td>
                <td>${b.author}</td>
                <td>${b.genre || ''}</td>
                <td>${b.isbn || ''}</td>
                <td>${b.publisher || ''}</td>
                <td>${b.available_copies}/${b.total_copies}</td>
                <td class="action-btns">
                    <button class="btn-view" onclick="viewBook(${b.id})">View</button>
                    <button class="btn-edit" onclick="editBook(${b.id})">Edit</button>
                    <button class="btn-delete" onclick="deleteBook(${b.id})">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }).catch(err => console.error('Failed loading books', err));
}

// Members Management Functions
function addMember(event) {
    event.preventDefault();
    const name = document.getElementById('memberName').value;
    const email = document.getElementById('memberEmail').value;
    const phone = document.getElementById('memberPhone').value;
    const address = document.getElementById('memberAddress').value;
    const type = document.getElementById('membershipType').value;

    authFetch('/api/members', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, address, membership_type: type })
    }).then(r => r.json()).then(() => {
        document.getElementById('addMemberForm').reset();
        toggleForm('memberForm');
        loadMembers();
        alert('Member Registered Successfully');
    }).catch(err => { console.error(err); alert('Failed to register member'); });
}

function searchMembers() {
    const input = document.getElementById('searchInput').value.toLowerCase();
    const table = document.getElementById('membersTable');
    const rows = table.getElementsByTagName('tbody')[0].getElementsByTagName('tr');
    for (let i = 0; i < rows.length; i++) {
        const cells = rows[i].getElementsByTagName('td');
        let found = false;
        for (let j = 0; j < cells.length; j++) {
            if (cells[j].innerText.toLowerCase().includes(input)) { found = true; break; }
        }
        rows[i].style.display = found ? '' : 'none';
    }
}

// Search loans table by any visible cell content
function searchLoans() {
    const input = (document.getElementById('searchInput') || {}).value;
    if (typeof input === 'undefined') return;
    const q = input.toLowerCase();
    const table = document.getElementById('loansTable');
    if (!table) return;
    const rows = table.getElementsByTagName('tbody')[0].getElementsByTagName('tr');
    for (let i = 0; i < rows.length; i++) {
        const cells = rows[i].getElementsByTagName('td');
        let found = false;
        for (let j = 0; j < cells.length; j++) {
            if (cells[j].innerText.toLowerCase().includes(q)) { found = true; break; }
        }
        rows[i].style.display = found ? '' : 'none';
    }
}

function viewMember(memberId) {
    authFetch(`/api/members/${memberId}`).then(r => r.json()).then(m => {
        alert(`Name: ${m.name}\nEmail: ${m.email}\nPhone: ${m.phone}\nAddress: ${m.address}\nType: ${m.membership_type}`);
    }).catch(() => alert('Failed to load member'));
}

function editMember(memberId) {
    const name = prompt('New name (leave blank to keep)');
    if (name === null) return;
    authFetch(`/api/members/${memberId}`, { method: 'PUT', body: JSON.stringify({ name }) }).then(r => r.json()).then(() => { loadMembers(); alert('Member updated'); }).catch(() => alert('Update failed'));
}

function deleteMember(memberId) {
    if (confirm(`Are you sure you want to delete Member ID: ${memberId}?`)) {
        authFetch(`/api/members/${memberId}`, { method: 'DELETE' }).then(() => { loadMembers(); alert('Member deleted'); }).catch(() => alert('Delete failed'));
    }
}

// Load members from API
function loadMembers() {
    const tbody = document.querySelector('#membersTable tbody');
    authFetch('/api/members').then(r => r.json()).then(list => {
        tbody.innerHTML = '';
        list.forEach(m => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>M${m.id.toString().padStart(3,'0')}</td>
                <td>${m.name}</td>
                <td>${m.email}</td>
                <td>${m.phone || ''}</td>
                <td>${new Date(m.created_at).toISOString().split('T')[0]}</td>
                <td>${m.membership_type || ''}</td>
                <td>Active</td>
                <td class="action-btns">
                    <button class="btn-view" onclick="viewMember(${m.id})">View</button>
                    <button class="btn-edit" onclick="editMember(${m.id})">Edit</button>
                    <button class="btn-delete" onclick="deleteMember(${m.id})">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }).catch(err => console.error('Failed loading members', err));
}

// Loans Management Functions
function issueLoan(event) {
    event.preventDefault();
    const memberId = document.getElementById('loanMemberId').value.replace(/^M/, '');
    const bookId = document.getElementById('loanBookId').value.replace(/^B/, '');
    const issueDate = document.getElementById('loanIssueDate').value;
    const dueDate = document.getElementById('loanDueDate').value;
    authFetch('/api/loans/issue', { method: 'POST', body: JSON.stringify({ member_id: parseInt(memberId,10), book_id: parseInt(bookId,10), issue_date: issueDate, due_date: dueDate }) })
        .then(r => r.json()).then(() => { document.getElementById('addLoanForm').reset(); toggleForm('loanForm'); loadLoans(); alert('Book Issued Successfully'); })
        .catch(() => alert('Failed to issue loan'));
}

function viewLoan(loanId) {
    authFetch(`/api/loans`).then(r => r.json()).then(list => {
        const l = list.find(x => x.id === parseInt(loanId.replace(/^L/, ''), 10));
        if (!l) return alert('Loan not found');
        alert(`Book: ${l.book_title}\nMember: ${l.member_name}\nIssue: ${l.issue_date}\nDue: ${l.due_date}\nReturn: ${l.return_date || '-'}\nFine: ${l.fine}`);
    }).catch(() => alert('Failed to load loan'));
}

function returnBook(loanId) {
    if (!confirm(`Process return for Loan ID: ${loanId}?`)) return;
    const id = parseInt(loanId.replace(/^L/, ''), 10);
    authFetch(`/api/loans/return/${id}`, { method: 'POST', body: JSON.stringify({ return_date: new Date().toISOString().split('T')[0] }) })
        .then(r => r.json()).then(() => { loadLoans(); alert('Book returned successfully'); }).catch(() => alert('Return failed'));
}

// Load loans
function loadLoans() {
    const tbody = document.querySelector('#loansTable tbody');
    authFetch('/api/loans').then(r => r.json()).then(list => {
        tbody.innerHTML = '';
        list.forEach(l => {
            const tr = document.createElement('tr');
            const status = l.return_date ? 'Returned' : (new Date(l.due_date) < new Date() ? 'Overdue' : 'Active');
            tr.innerHTML = `
                <td>L${l.id.toString().padStart(3,'0')}</td>
                <td>${l.book_title}</td>
                <td>${l.member_name}</td>
                <td>${l.issue_date}</td>
                <td>${l.due_date}</td>
                <td>${l.return_date || '-'}</td>
                <td>${status}</td>
                <td>${l.fine || 0}</td>
                <td class="action-btns">${l.return_date ? `<button class="btn-view" onclick="viewLoan('L${l.id}')">View</button>` : `<button class="btn-primary" onclick="returnBook('L${l.id}')">Return</button>`}</td>
            `;
            tbody.appendChild(tr);
        });
    }).catch(err => console.error('Failed loading loans', err));
}

// Reports Functions
function generateReport(reportType) {
    const reportDisplay = document.getElementById('reportDisplay');
    const reportTitle = document.getElementById('reportTitle');
    const reportTableHead = document.getElementById('reportTableHead');
    const reportTableBody = document.getElementById('reportTableBody');
    
    reportDisplay.style.display = 'block';
    
    // Clear previous report
    reportTableHead.innerHTML = '';
    reportTableBody.innerHTML = '';
    
    const apiMap = {
        circulation: '/api/reports/circulation',
        overdue: '/api/reports/overdue',
        inventory: '/api/reports/inventory'
    };

    // extend map for additional reports
    apiMap.fines = '/api/reports/fines';
    apiMap.members = '/api/reports/members';
    apiMap.monthly = '/api/reports/monthly';
    if (apiMap[reportType]) {
        reportTitle.innerText = reportType.charAt(0).toUpperCase() + reportType.slice(1) + ' Report';
        reportTableHead.innerHTML = '';
        reportTableBody.innerHTML = '';
            authFetch(apiMap[reportType]).then(r => r.json()).then(rows => {
                if (!rows || rows.length === 0) {
                    reportTableHead.innerHTML = `<tr><th>Info</th></tr>`;
                    reportTableBody.innerHTML = `<tr><td style="text-align:center">No data available for this report</td></tr>`;
                    return;
                }
            if (reportType === 'circulation') {
                reportTableHead.innerHTML = `<tr><th>Book ID</th><th>Title</th><th>Author</th><th>Times Borrowed</th><th>Currently Issued</th></tr>`;
                rows.forEach(rw => reportTableBody.insertAdjacentHTML('beforeend', `<tr><td>B${rw.book_id}</td><td>${rw.title}</td><td>${rw.author}</td><td>${rw.times_borrowed}</td><td>${rw.currently_issued}</td></tr>`));
            } else if (reportType === 'overdue') {
                reportTableHead.innerHTML = `<tr><th>Loan ID</th><th>Book Title</th><th>Member Name</th><th>Due Date</th><th>Days Overdue</th><th>Fine Amount</th></tr>`;
                rows.forEach(rw => reportTableBody.insertAdjacentHTML('beforeend', `<tr><td>L${rw.loan_id}</td><td>${rw.book_title}</td><td>${rw.member_name}</td><td>${rw.due_date}</td><td>${Math.max(0, Math.floor(rw.days_overdue))}</td><td>${rw.fine || 0}</td></tr>`));
            } else if (reportType === 'inventory') {
                reportTableHead.innerHTML = `<tr><th>Book ID</th><th>Title</th><th>Genre</th><th>Total Copies</th><th>Available</th><th>Issued</th></tr>`;
                rows.forEach(rw => reportTableBody.insertAdjacentHTML('beforeend', `<tr><td>B${rw.book_id}</td><td>${rw.title}</td><td>${rw.genre || ''}</td><td>${rw.total_copies}</td><td>${rw.available_copies}</td><td>${rw.issued}</td></tr>`));
            }
            // additional report renderers
            if (reportType === 'fines') {
                reportTableHead.innerHTML = `<tr><th>Loan ID</th><th>Member</th><th>Book</th><th>Due Date</th><th>Days Overdue</th><th>Fine</th></tr>`;
                rows.forEach(rw => reportTableBody.insertAdjacentHTML('beforeend', `<tr><td>L${rw.loan_id}</td><td>${rw.member_name}</td><td>${rw.book_title}</td><td>${rw.due_date}</td><td>${Math.max(0, Math.floor(rw.days_overdue || 0))}</td><td>${rw.fine || 0}</td></tr>`));
            }
            if (reportType === 'members') {
                reportTableHead.innerHTML = `<tr><th>Member ID</th><th>Name</th><th>Email</th><th>Times Borrowed</th><th>Total Fines</th><th>Last Issue</th></tr>`;
                rows.forEach(rw => reportTableBody.insertAdjacentHTML('beforeend', `<tr><td>M${rw.member_id}</td><td>${rw.name}</td><td>${rw.email}</td><td>${rw.times_borrowed || rw.times_borrowed === 0 ? rw.times_borrowed : (rw.times_borrowed===undefined?0:rw.times_borrowed)}</td><td>${rw.total_fines || 0}</td><td>${rw.last_issue || '-'}</td></tr>`));
            }
            if (reportType === 'monthly') {
                reportTableHead.innerHTML = `<tr><th>Month</th><th>Loans</th><th>Fines</th></tr>`;
                rows.forEach(rw => reportTableBody.insertAdjacentHTML('beforeend', `<tr><td>${rw.month}</td><td>${rw.loans}</td><td>${(rw.fines || rw.fines === 0) ? rw.fines : 0}</td></tr>`));
            }
        }).catch(err => { console.error(err); alert('Failed to fetch report'); });
    } else {
        // fallback: keep the static implementations for other reports
        switch(reportType) {
            case 'fines':
            case 'members':
            case 'monthly':
                // keep existing hard-coded content for these types
                break;
        }
    }
    
    // Scroll to report
    reportDisplay.scrollIntoView({ behavior: 'smooth' });
}

// Set current date for date inputs
window.addEventListener('DOMContentLoaded', (event) => {
    const today = new Date().toISOString().split('T')[0];
    const issueDateInput = document.getElementById('loanIssueDate');
    const dueDateInput = document.getElementById('loanDueDate');
    if (issueDateInput) {
        issueDateInput.value = today;
        issueDateInput.min = today;
    }

    if (dueDateInput) {
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 14);
        dueDateInput.value = dueDate.toISOString().split('T')[0];
        dueDateInput.min = today;
    }

    // Try to load tables
    if (document.querySelector('#booksTable')) loadBooks();
    if (document.querySelector('#membersTable')) loadMembers();
    if (document.querySelector('#loansTable')) loadLoans();
    // Ensure header is treated as fixed nav across all pages (adds spacing)
    try {
        const hdr = document.querySelector('header');
        if (hdr && !hdr.classList.contains('main-nav')) {
            hdr.classList.add('main-nav');
            document.body.classList.add('has-fixed-nav');
        } else if (hdr && hdr.classList.contains('main-nav')) {
            document.body.classList.add('has-fixed-nav');
        }
    } catch (e) { /* ignore */ }
});