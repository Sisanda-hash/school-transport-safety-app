alert("JavaScript loaded");

// ==================== AUTH FUNCTIONS ====================

function signup() {
    let username = document.getElementById("newUser").value.trim();
    let password = document.getElementById("newPass").value;
    let role = document.getElementById("role").value;

    if (username == "" || password == "" || role == "") {
        alert("Please complete all fields");
        return;
    }

    // Check if username already exists
    if (localStorage.getItem(username)) {
        alert("Username already exists. Please choose another.");
        return;
    }

    let user = {
        username: username,
        password: password,
        role: role,
        verified: role === 'driver' ? false : true,
        documents: [],
        documentStatus: role === 'driver' ? 'pending_upload' : 'approved',
        uploadedAt: null,
        verifiedAt: null,
        verifiedBy: null
    };

    localStorage.setItem(username, JSON.stringify(user));
    localStorage.setItem("currentUser", username);

    alert("Account created successfully!");

    if (role === 'driver') {
        window.location = "driver-upload.html";
    } else {
        window.location = "login.html";
    }
}

function login() {
    let username = document.getElementById("username").value.trim();
    let password = document.getElementById("password").value;

    let storedUser = localStorage.getItem(username);

    if (!storedUser) {
        alert("User not found");
        return;
    }

    let user = JSON.parse(storedUser);

    if (user.password !== password) {
        alert("Incorrect password");
        return;
    }

    localStorage.setItem("currentUser", username);

    if (user.role === "driver") {
        if (!user.verified) {
            if (user.documentStatus === 'pending_upload') {
                window.location = "driver-upload.html";
            } else if (user.documentStatus === 'pending_verification') {
                window.location = "driver-pending.html";
            } else if (user.documentStatus === 'rejected') {
                alert("Your application was declined. Please contact admin.");
                logout();
            }
            return;
        }
        window.location = "driver.html";
    } else if (user.role === "admin") {
        window.location = "admin.html";
    } else if (user.role === "teacher") {
        window.location = "teacher.html";
    } else if (user.role === "parent") {
        window.location = "parent.html";
    }
}

function logout() {
    localStorage.removeItem("currentUser");
    window.location = "login.html";
}

// ==================== DRIVER DOCUMENT FUNCTIONS ====================

function uploadDocuments() {
    let currentUser = localStorage.getItem("currentUser");
    if (!currentUser) {
        alert("Session expired. Please login again.");
        window.location = "login.html";
        return;
    }

    let user = JSON.parse(localStorage.getItem(currentUser));
    
    let licenseFile = document.getElementById("license").files[0];
    let permitFile = document.getElementById("permit").files[0];
    let insuranceFile = document.getElementById("insurance").files[0];
    let idFile = document.getElementById("idDoc").files[0];

    if (!licenseFile || !permitFile || !insuranceFile || !idFile) {
        alert("Please upload all required documents");
        return;
    }

    // Check file sizes (limit to 1MB each for localStorage)
    let maxSize = 1024 * 1024; // 1MB
    let files = [licenseFile, permitFile, insuranceFile, idFile];
    for (let file of files) {
        if (file.size > maxSize) {
            alert(`File ${file.name} is too large. Maximum size is 1MB per file.`);
            return;
        }
    }

    let documents = [];
    let filesProcessed = 0;
    let totalFiles = 4;

    function processFile(file, docType) {
        let reader = new FileReader();
        reader.onload = function(e) {
            documents.push({
                type: docType,
                name: file.name,
                data: e.target.result,
                uploadedAt: new Date().toISOString()
            });
            
            filesProcessed++;
            if (filesProcessed === totalFiles) {
                user.documents = documents;
                user.documentStatus = 'pending_verification';
                user.uploadedAt = new Date().toISOString();
                
                localStorage.setItem(currentUser, JSON.stringify(user));
                alert("Documents uploaded successfully! Pending admin verification.");
                window.location = "driver-pending.html";
            }
        };
        reader.onerror = function() {
            alert("Error reading file. Please try again.");
        };
        reader.readAsDataURL(file);
    }

    processFile(licenseFile, 'Driver License');
    processFile(permitFile, 'Vehicle Permit');
    processFile(insuranceFile, 'Insurance');
    processFile(idFile, 'ID Document');
}

// ==================== ADMIN VERIFICATION FUNCTIONS ====================

function loadPendingVerifications() {
    let pendingList = document.getElementById("pendingList");
    if (!pendingList) return;

    pendingList.innerHTML = "";
    let hasPending = false;

    for (let i = 0; i < localStorage.length; i++) {
        let key = localStorage.key(i);
        if (key === "currentUser") continue;

        let userData = localStorage.getItem(key);
        try {
            let user = JSON.parse(userData);
            if (user.role === 'driver' && user.documentStatus === 'pending_verification') {
                hasPending = true;
                let item = document.createElement("div");
                item.className = "card";
                item.style.marginBottom = "15px";
                item.innerHTML = `
                    <div class="driver-header" onclick="toggleDocuments('${user.username}')" style="cursor:pointer; display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <strong style="color:#0a3d91; font-size:18px;">👤 ${user.username}</strong>
                            <span style="color:#666; margin-left:15px; font-size:14px;">📅 ${new Date(user.uploadedAt).toLocaleDateString()}</span>
                        </div>
                        <span style="color:#1b5edb; font-size:20px;">▼</span>
                    </div>
                    <div class="documents-panel" id="docs-${user.username}" style="display:none; margin-top:20px; padding-top:20px; border-top:2px solid #f4f7fb;">
                        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:15px; margin-bottom:20px;">
                            ${user.documents.map(doc => `
                                <div style="border:1px solid #ddd; padding:15px; border-radius:5px; text-align:center; background:#f4f7fb;">
                                    <h4 style="margin:0 0 10px 0; color:#0a3d91;">${doc.type}</h4>
                                    <p style="font-size:12px; color:#666; margin-bottom:10px; word-break:break-all;">${doc.name}</p>
                                    <button onclick="event.stopPropagation(); viewDocument('${doc.data}')" style="background:#1b5edb; padding:8px 15px; font-size:12px;">View</button>
                                </div>
                            `).join('')}
                        </div>
                        <div style="display:flex; gap:10px; justify-content:center; padding-top:20px; border-top:2px solid #e0e0e0;">
                            <button onclick="event.stopPropagation(); verifyDriver('${user.username}', true)" style="background:#4CAF50; padding:12px 40px; font-size:16px; font-weight:bold;">✓ Approve</button>
                            <button onclick="event.stopPropagation(); verifyDriver('${user.username}', false)" style="background:#f44336; padding:12px 40px; font-size:16px; font-weight:bold;">✗ Decline</button>
                        </div>
                    </div>
                `;
                pendingList.appendChild(item);
            }
        } catch (e) {
            continue;
        }
    }

    if (!hasPending) {
        pendingList.innerHTML = "<div class='card' style='text-align:center; color:#666; padding:50px;'><h3>No pending verifications</h3><p>All driver applications have been processed.</p></div>";
    }
}

function toggleDocuments(username) {
    let panel = document.getElementById(`docs-${username}`);
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

function viewDocument(dataUrl) {
    let newWindow = window.open();
    newWindow.document.write(`
        <html>
        <head><title>Document View</title></head>
        <body style="margin:0; display:flex; justify-content:center; align-items:center; min-height:100vh; background:#333;">
            <img src="${dataUrl}" style="max-width:90%; max-height:90vh; box-shadow:0 0 20px rgba(0,0,0,0.5);">
        </body>
        </html>
    `);
}

function verifyDriver(username, approved) {
    let user = JSON.parse(localStorage.getItem(username));
    
    if (approved) {
        user.verified = true;
        user.documentStatus = 'approved';
        user.verifiedAt = new Date().toISOString();
        user.verifiedBy = localStorage.getItem("currentUser");
        alert(`✓ Driver ${username} has been approved!`);
    } else {
        user.documentStatus = 'rejected';
        user.verified = false;
        // Keep documents for reference but mark as rejected
        alert(`✗ Driver ${username} has been declined.`);
    }
    
    localStorage.setItem(username, JSON.stringify(user));
    loadPendingVerifications();
}

// ==================== CHECK ACCESS FUNCTIONS ====================

function checkDriverAccess() {
    let currentUser = localStorage.getItem("currentUser");
    if (!currentUser) {
        window.location = "login.html";
        return;
    }

    let user = JSON.parse(localStorage.getItem(currentUser));
    
    if (user.role !== 'driver') {
        window.location = "login.html";
        return;
    }

    if (!user.verified) {
        if (user.documentStatus === 'pending_upload') {
            window.location = "driver-upload.html";
        } else if (user.documentStatus === 'pending_verification') {
            window.location = "driver-pending.html";
        } else if (user.documentStatus === 'rejected') {
            alert("Your application was declined. Please contact admin.");
            logout();
        }
        return;
    }
}

function checkAdminAccess() {
    let currentUser = localStorage.getItem("currentUser");
    if (!currentUser) {
        window.location = "login.html";
        return;
    }

    let user = JSON.parse(localStorage.getItem(currentUser));
    if (user.role !== 'admin') {
        window.location = "login.html";
        return;
    }
}

// ==================== INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById("pendingList")) {
        loadPendingVerifications();
    }
});