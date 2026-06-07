// ==================== GGANDA RESTAURANT CONNECTOR ====================
// This file bridges the Customer Interface (index.html) and Admin Panel (admin.html)

(function() {
    console.log('🔌 Gganda Connector v1.0 - Bridging User & Admin Panels');

    // ========== STORAGE KEYS ==========
    const STORAGE = {
        ORDERS: 'gganda_orders',
        MENU: 'gganda_menu',
        ACTIVITY: 'gganda_activity_feed',
        CUSTOMERS: 'gganda_customers',
        SETTINGS: 'gganda_settings'
    };

    // ========== DEFAULT MENU ==========
    const DEFAULT_MENU = [
        { id: 101, name: 'Local Chicken Luwombo', price: 16000, img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80' },
        { id: 102, name: 'Fried Pork Bites with Gonja', price: 13000, img: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=400&q=80' },
        { id: 103, name: 'Beef Katogo Breakfast', price: 7500, img: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?auto=format&fit=crop&w=400&q=80' },
        { id: 104, name: 'Fresh Fish Stew & Matooke', price: 15000, img: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=80' }
    ];

    function getData(key, defaultValue = null) {
        const stored = localStorage.getItem(key);
        if (stored) {
            try {
                return JSON.parse(stored);
            } catch(e) {
                return defaultValue;
            }
        }
        return defaultValue;
    }

    function setData(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
        window.dispatchEvent(new CustomEvent('gganda_data_change', {
            detail: { key: key, data: value }
        }));
    }

    function addActivity(action, details, type = 'activity') {
        const activities = getData(STORAGE.ACTIVITY, []);
        const newActivity = {
            id: Date.now(),
            action: action,
            details: details,
            type: type,
            timestamp: new Date().toISOString(),
            time: new Date().toLocaleTimeString(),
            date: new Date().toLocaleDateString()
        };
        activities.unshift(newActivity);
        while(activities.length > 100) activities.pop();
        setData(STORAGE.ACTIVITY, activities);
        console.log(`📝 [Activity] ${action}: ${details}`);
        return newActivity;
    }

    function getOrders() {
        return getData(STORAGE.ORDERS, []);
    }

    function addOrder(orderData) {
        const orders = getOrders();
        const newOrder = {
            id: Date.now(),
            orderRef: 'ORD-' + Math.floor(Math.random() * 9000 + 1000),
            customerName: orderData.customerName || 'Guest',
            items: orderData.items || [],
            totalAmount: orderData.totalAmount || 0,
            status: 'confirmed',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        orders.unshift(newOrder);
        setData(STORAGE.ORDERS, orders);
        
        addActivity(
            `🛒 New Order #${newOrder.orderRef}`,
            `${newOrder.customerName} placed order worth UGX ${newOrder.totalAmount.toLocaleString()}`,
            'order'
        );
        
        updateCustomerStats(newOrder.customerName, newOrder.totalAmount);
        
        return newOrder;
    }

    function updateOrderStatus(orderId, newStatus) {
        const orders = getOrders();
        const orderIndex = orders.findIndex(o => o.id == orderId);
        if (orderIndex !== -1) {
            const oldStatus = orders[orderIndex].status;
            orders[orderIndex].status = newStatus;
            orders[orderIndex].updatedAt = new Date().toISOString();
            setData(STORAGE.ORDERS, orders);
            
            addActivity(
                `📦 Order Status Update`,
                `Order ${orders[orderIndex].orderRef} changed from ${oldStatus} → ${newStatus}`,
                'order'
            );
            return true;
        }
        return false;
    }

    function getMenu() {
        let menu = getData(STORAGE.MENU, null);
        if (!menu || menu.length === 0) {
            menu = DEFAULT_MENU;
            setData(STORAGE.MENU, menu);
        }
        return menu;
    }

    function addMenuItem(item) {
        const menu = getMenu();
        const newId = Date.now() % 10000 + 200;
        const newItem = {
            id: newId,
            name: item.name,
            price: item.price,
            img: item.img || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c'
        };
        menu.push(newItem);
        setData(STORAGE.MENU, menu);
        addActivity(`🍽️ Menu Item Added`, `${item.name} added to menu (UGX ${item.price})`, 'menu');
        return newItem;
    }

    function updateMenuItem(itemId, updates) {
        const menu = getMenu();
        const index = menu.findIndex(i => i.id == itemId);
        if (index !== -1) {
            const oldName = menu[index].name;
            menu[index] = { ...menu[index], ...updates };
            setData(STORAGE.MENU, menu);
            addActivity(`✏️ Menu Updated`, `${oldName} → ${updates.name || oldName}`, 'menu');
            return true;
        }
        return false;
    }

    function deleteMenuItem(itemId) {
        const menu = getMenu();
        const deleted = menu.find(i => i.id == itemId);
        const newMenu = menu.filter(i => i.id != itemId);
        setData(STORAGE.MENU, newMenu);
        if (deleted) {
            addActivity(`🗑️ Menu Item Deleted`, `${deleted.name} removed from menu`, 'menu');
        }
        return deleted;
    }

    function getCustomers() {
        return getData(STORAGE.CUSTOMERS, []);
    }

    function updateCustomerStats(customerName, orderAmount) {
        const customers = getCustomers();
        let customer = customers.find(c => c.name === customerName);
        
        if (!customer) {
            customer = {
                name: customerName,
                firstOrder: new Date().toISOString(),
                orderCount: 0,
                totalSpent: 0,
                lastOrder: null
            };
            customers.push(customer);
        }
        
        customer.orderCount++;
        customer.totalSpent += orderAmount;
        customer.lastOrder = new Date().toISOString();
        
        setData(STORAGE.CUSTOMERS, customers);
    }

    function trackCustomerAction(customerName, action, details) {
        addActivity(`👤 ${action}`, `${customerName}: ${details}`, 'customer');
        
        const customers = getCustomers();
        let customer = customers.find(c => c.name === customerName);
        if (!customer) {
            customer = {
                name: customerName,
                firstOrder: new Date().toISOString(),
                orderCount: 0,
                totalSpent: 0,
                lastOrder: null,
                actions: []
            };
            customers.push(customer);
        }
        
        if (!customer.actions) customer.actions = [];
        customer.actions.unshift({
            action: action,
            details: details,
            time: new Date().toISOString()
        });
        
        setData(STORAGE.CUSTOMERS, customers);
    }

    function getDashboardStats() {
        const orders = getOrders();
        const menu = getMenu();
        const customers = getCustomers();
        
        const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
        const pendingOrders = orders.filter(o => o.status === 'confirmed').length;
        const cookingOrders = orders.filter(o => o.status === 'cooking').length;
        const deliveredOrders = orders.filter(o => o.status === 'delivered').length;
        
        const last7Days = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dayStr = date.toDateString();
            const dayRevenue = orders
                .filter(o => new Date(o.createdAt).toDateString() === dayStr)
                .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
            last7Days.push({
                date: date.toLocaleDateString(),
                revenue: dayRevenue,
                orders: orders.filter(o => new Date(o.createdAt).toDateString() === dayStr).length
            });
        }
        
        return {
            totalOrders: orders.length,
            totalRevenue: totalRevenue,
            totalCustomers: customers.length,
            menuItems: menu.length,
            pendingOrders: pendingOrders,
            cookingOrders: cookingOrders,
            deliveredOrders: deliveredOrders,
            recentRevenue: last7Days
        };
    }

    function getRecentActivity(limit = 30) {
        return getData(STORAGE.ACTIVITY, []).slice(0, limit);
    }

    function exportBackup() {
        return {
            orders: getOrders(),
            menu: getMenu(),
            customers: getCustomers(),
            activity: getData(STORAGE.ACTIVITY, []),
            exportDate: new Date().toISOString()
        };
    }

    function importBackup(backupData) {
        if (backupData.orders) setData(STORAGE.ORDERS, backupData.orders);
        if (backupData.menu) setData(STORAGE.MENU, backupData.menu);
        if (backupData.customers) setData(STORAGE.CUSTOMERS, backupData.customers);
        if (backupData.activity) setData(STORAGE.ACTIVITY, backupData.activity);
        addActivity('📥 Data Restored', 'System data restored from backup', 'admin');
    }

    function resetToDemo() {
        setData(STORAGE.ORDERS, []);
        setData(STORAGE.MENU, DEFAULT_MENU);
        setData(STORAGE.CUSTOMERS, []);
        setData(STORAGE.ACTIVITY, []);
        addActivity('🔄 System Reset', 'All data reset to demo state', 'admin');
    }

    window.GgandaConnector = {
        getOrders: getOrders,
        addOrder: addOrder,
        updateOrderStatus: updateOrderStatus,
        getMenu: getMenu,
        addMenuItem: addMenuItem,
        updateMenuItem: updateMenuItem,
        deleteMenuItem: deleteMenuItem,
        getCustomers: getCustomers,
        trackCustomerAction: trackCustomerAction,
        addActivity: addActivity,
        getRecentActivity: getRecentActivity,
        getDashboardStats: getDashboardStats,
        exportBackup: exportBackup,
        importBackup: importBackup,
        resetToDemo: resetToDemo,
        forceSync: function() {
            window.dispatchEvent(new StorageEvent('storage', {
                key: 'gganda_sync',
                newValue: Date.now().toString()
            }));
        },
        onDataChange: function(callback) {
            window.addEventListener('gganda_data_change', (e) => {
                callback(e.detail.key, e.detail.data);
            });
            window.addEventListener('storage', (e) => {
                if (e.key && e.key.startsWith('gganda_')) {
                    callback(e.key, e.newValue ? JSON.parse(e.newValue) : null);
                }
            });
        }
    };

    console.log('✅ Gganda Connector Ready! Admin & User panels are now connected.');
})();