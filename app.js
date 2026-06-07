// Local In-Memory Database (Customized for Gganda Local Food Profiles)
let REST_MENU = [
    { id: 101, name: 'Local Chicken Luwombo', price: 16000, img: 'luwombo.png' },
    { id: 102, name: 'Fruits and Juice', price: 6000, img: 'fruit.png' },
    { id: 103, name: 'Rolex', price: 7500, img: 'rolex.png' },
    { id: 104, name: 'Hot Caked Fish Stew and Spices', price: 15000, img: 'fish.png' }
        
];

// App Global States 
let globalCart = [];
let activeUser = null;

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    generateMenuInterface();
    console.log('App loaded - Connector ready:', !!window.GgandaConnector);
});

// Generate Menu
function generateMenuInterface() {
    const container = document.getElementById('menu-container');
    if (!container) return;
    
    container.innerHTML = REST_MENU.map(dish => `
        <div class="menu-card">
            <img src="${dish.img}" alt="${dish.name}" class="menu-img">
            <div class="menu-info">
                <h3>${dish.name}</h3>
                <p style="color: #777; font-size: 0.85rem; margin-top:2px;">Prepared traditional style</p>
                <div class="menu-meta">
                    <span class="price">UGX ${dish.price.toLocaleString()}</span>
                    <button class="btn-add" onclick="addItemToCart(${dish.id})" title="Add Item">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Cart Functions
function toggleCart() {
    const drawer = document.getElementById('cart-drawer');
    if (drawer) drawer.classList.toggle('open');
}

function addItemToCart(itemId) {
    const targetItem = REST_MENU.find(i => i.id === itemId);
    if (!targetItem) return;
    
    const cartMatch = globalCart.find(i => i.id === itemId);
    if (cartMatch) {
        cartMatch.quantity += 1;
    } else {
        globalCart.push({ ...targetItem, quantity: 1 });
    }
    refreshCartDOM();
    triggerToastMessage(`${targetItem.name} added to your basket.`);
}

function refreshCartDOM() {
    const badgeCount = document.getElementById('cart-count');
    const displayContainer = document.getElementById('cart-items-container');
    const grandTotal = document.getElementById('cart-total');

    let totalItems = globalCart.reduce((acc, current) => acc + current.quantity, 0);
    let cumulativePrice = globalCart.reduce((acc, current) => acc + (current.price * current.quantity), 0);

    if (badgeCount) badgeCount.innerText = totalItems;

    if (!displayContainer) return;
    
    if (globalCart.length === 0) {
        displayContainer.innerHTML = `<p class="empty-msg">Your basket is currently empty.</p>`;
    } else {
        displayContainer.innerHTML = globalCart.map(item => `
            <div class="cart-item">
                <div>
                    <h4 style="font-size:0.95rem;">${item.name}</h4>
                    <p style="font-size:0.8rem; color:var(--gray)">${item.quantity} x UGX ${item.price.toLocaleString()}</p>
                </div>
                <span class="price" style="font-size:0.95rem">UGX ${(item.price * item.quantity).toLocaleString()}</span>
            </div>
        `).join('');
    }
    if (grandTotal) grandTotal.innerText = `UGX ${cumulativePrice.toLocaleString()}`;
}

// Auth Functions
function openAuthModal(viewType) {
    if (activeUser) {
        if (confirm(`Are you sure you want to logout, ${activeUser}?`)) {
            executeLogoutFlow();
        }
        return;
    }
    const modal = document.getElementById('auth-modal');
    if (modal) modal.classList.add('open');
    switchAuthView(viewType);
}

function closeAuthModal() {
    const modal = document.getElementById('auth-modal');
    if (modal) modal.classList.remove('open');
}

function switchAuthView(viewTarget) {
    const loginView = document.getElementById('login-view');
    const registerView = document.getElementById('register-view');
    
    if (viewTarget === 'login') {
        if (loginView) loginView.classList.remove('hidden');
        if (registerView) registerView.classList.add('hidden');
    } else {
        if (loginView) loginView.classList.add('hidden');
        if (registerView) registerView.classList.remove('hidden');
    }
}

function handleLogin(e) {
    e.preventDefault();
    const userField = document.getElementById('login-username').value.trim();
    
    if(userField) {
        setLoggedInState(userField);
        closeAuthModal();
        
        if (window.GgandaConnector) {
            GgandaConnector.trackCustomerAction(userField, 'Logged In', 'User signed into account');
        }
        
        triggerToastMessage(`Welcome back, ${userField}!`);
    }
}

function handleRegister(e) {
    e.preventDefault();
    const desiredUser = document.getElementById('reg-username').value.trim();
    
    if(desiredUser) {
        setLoggedInState(desiredUser);
        closeAuthModal();
        
        if (window.GgandaConnector) {
            GgandaConnector.trackCustomerAction(desiredUser, 'Registered', 'New account created');
        }
        
        triggerToastMessage(`Account created successfully as ${desiredUser}!`);
    }
}

function setLoggedInState(username) {
    activeUser = username;
    const welcomeSpan = document.getElementById('user-welcome');
    const usernameDisplay = document.getElementById('username-display');
    const authBtn = document.getElementById('auth-btn');
    
    if (welcomeSpan) welcomeSpan.classList.remove('hidden');
    if (usernameDisplay) usernameDisplay.innerText = username;
    if (authBtn) {
        authBtn.innerText = 'Logout';
        authBtn.style.background = 'var(--dark-color)';
    }
}

function executeLogoutFlow() {
    if (activeUser && window.GgandaConnector) {
        GgandaConnector.trackCustomerAction(activeUser, 'Logged Out', 'User signed out');
    }
    
    activeUser = null;
    const welcomeSpan = document.getElementById('user-welcome');
    const authBtn = document.getElementById('auth-btn');
    
    if (welcomeSpan) welcomeSpan.classList.add('hidden');
    if (authBtn) {
        authBtn.innerText = 'Login';
        authBtn.style.background = 'var(--dark-color)';
    }
    
    triggerToastMessage('Account logged out successfully.');
}

// CHECKOUT - This sends orders to Admin Panel
function checkout() {
    if (globalCart.length === 0) {
        triggerToastMessage('Please add food selections to your basket before checking out.');
        return;
    }

    if (!activeUser) {
        triggerToastMessage('Please Login or Register an account first to finalize your delivery routing.');
        openAuthModal('login');
        return;
    }

    // Calculate total
    const totalAmount = globalCart.reduce((acc, current) => acc + (current.price * current.quantity), 0);
    
    // Create order through connector (sends to admin panel)
    if (window.GgandaConnector) {
        const order = GgandaConnector.addOrder({
            customerName: activeUser,
            items: globalCart.map(item => ({
                id: item.id,
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                img: item.img
            })),
            totalAmount: totalAmount
        });
        
        // Track customer action
        GgandaConnector.trackCustomerAction(
            activeUser, 
            'Placed Order', 
            `Order #${order.orderRef} worth UGX ${totalAmount.toLocaleString()}`
        );
        
        triggerToastMessage(`Order #${order.orderRef} placed! Check admin panel.`);
        
        // Update tracking UI with order reference
        const orderHeader = document.querySelector('.tracker-header h3');
        if (orderHeader) {
            orderHeader.innerHTML = `Order Reference #${order.orderRef}`;
        }
    } else {
        triggerToastMessage('Order placed! (Connector not loaded)');
    }
    
    // Close cart and show tracking
    toggleCart();
    const ordersSection = document.getElementById('orders');
    const trackLink = document.getElementById('track-nav-link');
    
    if (ordersSection) ordersSection.classList.remove('hidden');
    if (trackLink) {
        trackLink.classList.remove('hidden');
        trackLink.classList.add('active');
    }
    
    document.getElementById('orders')?.scrollIntoView({ behavior: 'smooth' });

    // Clear basket
    globalCart = [];
    refreshCartDOM();
}

// Toast Notification
function triggerToastMessage(txt) {
    const bar = document.getElementById('toast');
    if (!bar) return;
    bar.innerText = txt;
    bar.classList.add('show');
    setTimeout(() => {
        bar.classList.remove('show');
    }, 3500);
}