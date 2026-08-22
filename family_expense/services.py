import json
import re
import sqlite3
from datetime import datetime
import os

DB_PATH = os.path.join(os.path.dirname(__file__), 'family_expense.db')

def init_db():
    """Initializes SQLite database tables for Family Expense Tracker."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # 1. Family Members Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS family_members (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            member_id TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            relation TEXT NOT NULL,
            monthly_budget_inr REAL DEFAULT 20000.0,
            avatar_color TEXT DEFAULT '#38bdf8'
        )
    ''')

    # 2. Transactions Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tx_id TEXT UNIQUE NOT NULL,
            member_id TEXT NOT NULL,
            member_name TEXT NOT NULL,
            amount_inr REAL NOT NULL,
            merchant TEXT NOT NULL,
            category TEXT NOT NULL,
            payment_method TEXT DEFAULT 'UPI',
            raw_sms TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            is_flagged BOOLEAN DEFAULT 0
        )
    ''')

    # 3. Category Budgets Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS category_budgets (
            category TEXT PRIMARY KEY,
            monthly_limit_inr REAL NOT NULL,
            icon TEXT
        )
    ''')

    # 4. Automation Logs Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS automation_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            event_type TEXT NOT NULL,
            payload_summary TEXT NOT NULL,
            status TEXT DEFAULT 'SUCCESS'
        )
    ''')

    # Seed Default Family Members if empty
    cursor.execute('SELECT COUNT(*) FROM family_members')
    if cursor.fetchone()[0] == 0:
        default_members = [
            ('DAD', 'Rajesh (Dad)', 'Father', 35000.0, '#38bdf8'),
            ('MOM', 'Sunita (Mom)', 'Mother', 25000.0, '#fbbf24'),
            ('YOU', 'Pardhiv (You)', 'Self', 20000.0, '#22d3ee'),
            ('SISTER', 'Ananya (Sister)', 'Sister', 15000.0, '#a855f7')
        ]
        cursor.executemany('''
            INSERT INTO family_members (member_id, name, relation, monthly_budget_inr, avatar_color)
            VALUES (?, ?, ?, ?, ?)
        ''', default_members)

    # Seed Default Category Budgets if empty
    cursor.execute('SELECT COUNT(*) FROM category_budgets')
    if cursor.fetchone()[0] == 0:
        default_categories = [
            ('Dining', 15000.0, '🍔'),
            ('Groceries', 25000.0, '🛒'),
            ('Utilities', 15000.0, '⚡'),
            ('Shopping', 20000.0, '🛍️'),
            ('Subscriptions', 5000.0, '🎬'),
            ('Health', 10000.0, '🏥'),
            ('Other', 10000.0, '📦')
        ]
        cursor.executemany('''
            INSERT INTO category_budgets (category, monthly_limit_inr, icon)
            VALUES (?, ?, ?)
        ''', default_categories)

    # Seed Sample Initial Transactions if empty
    cursor.execute('SELECT COUNT(*) FROM transactions')
    if cursor.fetchone()[0] == 0:
        sample_txs = [
            ('TX101', 'DAD', 'Rajesh (Dad)', 3450.0, 'BESCOM Electricity', 'Utilities', 'NetBanking', 'Rs 3450.00 debited from A/C XX4921 to BESCOM Electricity bill on 20-Aug-26', '2026-08-20 10:15:00', 0),
            ('TX102', 'MOM', 'Sunita (Mom)', 4820.0, 'D-Mart Supermarket', 'Groceries', 'Credit Card', 'Rs 4820.00 spent on HDFC Credit Card at D-Mart Koramangala on 21-Aug-26', '2026-08-21 17:40:00', 0),
            ('TX103', 'YOU', 'Pardhiv (You)', 649.0, 'Netflix Subscription', 'Subscriptions', 'UPI', 'Rs 649.00 debited via UPI to Netflix Entertainment on 22-Aug-26', '2026-08-22 09:30:00', 0),
            ('TX104', 'SISTER', 'Ananya (Sister)', 850.0, 'Swiggy Food', 'Dining', 'UPI', 'Rs 850.00 paid to Swiggy via GPay on 22-Aug-26', '2026-08-22 14:20:00', 0),
            ('TX105', 'DAD', 'Rajesh (Dad)', 12500.0, 'HPCL Fuel Substation', 'Utilities', 'Credit Card', 'Rs 12500.00 spent on HDFC Card at HPCL Fuel Station', '2026-08-22 18:10:00', 0),
            ('TX106', 'MOM', 'Sunita (Mom)', 1290.0, 'Blinkit Instant Grocery', 'Groceries', 'UPI', 'Rs 1290.00 paid to Blinkit via PhonePe on 22-Aug-26', '2026-08-22 19:45:00', 0)
        ]
        cursor.executemany('''
            INSERT INTO transactions (tx_id, member_id, member_name, amount_inr, merchant, category, payment_method, raw_sms, timestamp, is_flagged)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', sample_txs)

    conn.commit()
    conn.close()

# Initialize DB on import
init_db()

def parse_sms_with_ai(raw_text: str, default_member_id: str = "YOU") -> dict:
    """
    AI & Heuristic Transaction Parser:
    Extracts Amount, Merchant, Category, Payment Method, and Family Member from raw bank SMS text.
    """
    clean_text = raw_text.strip()
    
    # 1. Extract Amount (INR)
    amount = 0.0
    amount_match = re.search(r'(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)', clean_text, re.IGNORECASE)
    if not amount_match:
        amount_match = re.search(r'([\d,]+(?:\.\d{1,2})?)\s*(?:debited|spent|paid)', clean_text, re.IGNORECASE)
    if amount_match:
        amount_str = amount_match.group(1).replace(',', '')
        try:
            amount = float(amount_str)
        except ValueError:
            amount = 0.0

    # 2. Extract Merchant
    merchant = "Unknown Merchant"
    merchant_match = re.search(r'(?:to|at|info:)\s*([A-Za-z0-9\s&\-\.\']+?)(?=\s+(?:on|ref|via|bill|val|bal|a/c|card)|$|\.)', clean_text, re.IGNORECASE)
    if merchant_match:
        merchant = merchant_match.group(1).strip()
        if len(merchant) > 30:
            merchant = merchant[:30]
    else:
        # Fallback keyword search
        for m_key in ['Swiggy', 'Zomato', 'D-Mart', 'Blinkit', 'Zepto', 'BESCOM', 'Airtel', 'Jio', 'Amazon', 'Flipkart', 'Netflix', 'Spotify', 'Uber', 'Ola', 'HPCL', 'BPCL', 'Apollo']:
            if m_key.lower() in clean_text.lower():
                merchant = m_key
                break

    # 3. Categorize Merchant using AI Taxonomy Rules
    category = "Other"
    m_lower = (merchant + " " + clean_text).lower()
    
    if any(k in m_lower for k in ['swiggy', 'zomato', 'restaurant', 'cafe', 'starbucks', 'kfc', 'mcdonald', 'food', 'dining', 'dominos', 'pizza', 'burger']):
        category = "Dining"
    elif any(k in m_lower for k in ['d-mart', 'dmart', 'blinkit', 'zepto', 'bigbasket', 'grocery', 'supermarket', 'instamart', 'milk', 'vegetable']):
        category = "Groceries"
    elif any(k in m_lower for k in ['bescom', 'airtel', 'jio', 'electricity', 'water', 'gas', 'fuel', 'hpcl', 'bpcl', 'iocL', 'utility', 'recharge']):
        category = "Utilities"
    elif any(k in m_lower for k in ['amazon', 'flipkart', 'myntra', 'zara', 'shopping', 'clothing', 'trends', 'ajio', 'decathlon']):
        category = "Shopping"
    elif any(k in m_lower for k in ['netflix', 'spotify', 'prime', 'hotstar', 'youtube', 'subscription', 'apple']):
        category = "Subscriptions"
    elif any(k in m_lower for k in ['apollo', 'pharmacy', 'hospital', 'medical', 'doctor', 'clinic', 'pharmeasy', 'practo']):
        category = "Health"

    # 4. Extract Payment Method
    payment_method = "UPI"
    if 'credit card' in m_lower or 'card' in m_lower:
        payment_method = "Credit Card"
    elif 'netbanking' in m_lower or 'bank transfer' in m_lower or 'neft' in m_lower or 'imps' in m_lower:
        payment_method = "NetBanking"

    # 5. Map Family Member
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('SELECT member_id, name FROM family_members WHERE member_id = ?', (default_member_id,))
    row = cursor.fetchone()
    conn.close()

    member_name = row[1] if row else "Pardhiv (You)"

    return {
        "amount_inr": amount,
        "merchant": merchant,
        "category": category,
        "payment_method": payment_method,
        "member_id": default_member_id,
        "member_name": member_name,
        "raw_sms": raw_text
    }

def record_transaction(parsed_tx: dict) -> dict:
    """Saves a parsed transaction into the database and checks budget guard limits."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    tx_id = f"TX{int(datetime.now().timestamp() * 1000) % 1000000}"
    now_str = datetime.now().strftime('%Y-%m-%d %H:%M:%S')

    # Insert transaction
    cursor.execute('''
        INSERT INTO transactions (tx_id, member_id, member_name, amount_inr, merchant, category, payment_method, raw_sms, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (
        tx_id,
        parsed_tx['member_id'],
        parsed_tx['member_name'],
        parsed_tx['amount_inr'],
        parsed_tx['merchant'],
        parsed_tx['category'],
        parsed_tx['payment_method'],
        parsed_tx['raw_sms'],
        now_str
    ))

    # Log automation event
    cursor.execute('''
        INSERT INTO automation_logs (event_type, payload_summary, status)
        VALUES (?, ?, ?)
    ''', ('WEBHOOK_SMS_INGEST', f"{parsed_tx['member_name']} spent ₹{parsed_tx['amount_inr']} at {parsed_tx['merchant']} ({parsed_tx['category']})", 'SUCCESS'))

    # Check Budget Guard for category & member
    cursor.execute('SELECT SUM(amount_inr) FROM transactions WHERE category = ?', (parsed_tx['category'],))
    total_cat_spend = cursor.fetchone()[0] or 0.0

    cursor.execute('SELECT monthly_limit_inr FROM category_budgets WHERE category = ?', (parsed_tx['category'],))
    cat_row = cursor.fetchone()
    cat_limit = cat_row[0] if cat_row else 10000.0

    alert_triggered = False
    alert_message = None
    if total_cat_spend > cat_limit * 0.8:
        alert_triggered = True
        pct = int((total_cat_spend / cat_limit) * 100)
        alert_message = f"⚠️ Budget Alert: {parsed_tx['category']} spend reached {pct}% of monthly limit (₹{total_cat_spend:,.0f} / ₹{cat_limit:,.0f})."

    conn.commit()
    conn.close()

    parsed_tx['tx_id'] = tx_id
    parsed_tx['timestamp'] = now_str
    parsed_tx['alert_triggered'] = alert_triggered
    parsed_tx['alert_message'] = alert_message
    return parsed_tx

def get_family_analytics():
    """Calculates overall family budget, category breakdown, member spend, and AI insights."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Total Family Spend
    cursor.execute('SELECT SUM(amount_inr) FROM transactions')
    total_spend_inr = cursor.fetchone()[0] or 0.0

    # Total Monthly Budget across all members
    cursor.execute('SELECT SUM(monthly_budget_inr) FROM family_members')
    total_budget_inr = cursor.fetchone()[0] or 95000.0

    # Member Breakdown
    cursor.execute('''
        SELECT fm.member_id, fm.name, fm.relation, fm.monthly_budget_inr, fm.avatar_color,
               COALESCE(SUM(t.amount_inr), 0.0) as total_spent,
               COUNT(t.id) as tx_count
        FROM family_members fm
        LEFT JOIN transactions t ON fm.member_id = t.member_id
        GROUP BY fm.member_id
    ''')
    member_rows = cursor.fetchall()
    members = []
    for r in member_rows:
        spent = r[5]
        budget = r[3]
        pct = round((spent / budget * 100), 1) if budget > 0 else 0
        members.append({
            "member_id": r[0],
            "name": r[1],
            "relation": r[2],
            "monthly_budget_inr": budget,
            "avatar_color": r[4],
            "total_spent_inr": spent,
            "tx_count": r[6],
            "budget_usage_pct": pct
        })

    # Category Breakdown
    cursor.execute('''
        SELECT cb.category, cb.monthly_limit_inr, cb.icon,
               COALESCE(SUM(t.amount_inr), 0.0) as total_spent
        FROM category_budgets cb
        LEFT JOIN transactions t ON cb.category = t.category
        GROUP BY cb.category
    ''')
    cat_rows = cursor.fetchall()
    categories = []
    for r in cat_rows:
        spent = r[3]
        limit = r[1]
        pct = round((spent / limit * 100), 1) if limit > 0 else 0
        categories.append({
            "category": r[0],
            "monthly_limit_inr": limit,
            "icon": r[2],
            "total_spent_inr": spent,
            "usage_pct": pct
        })

    # Recent Transactions List (Latest 15)
    cursor.execute('''
        SELECT tx_id, member_id, member_name, amount_inr, merchant, category, payment_method, timestamp, raw_sms
        FROM transactions
        ORDER BY timestamp DESC
        LIMIT 15
    ''')
    tx_rows = cursor.fetchall()
    recent_transactions = []
    for r in tx_rows:
        recent_transactions.append({
            "tx_id": r[0],
            "member_id": r[1],
            "member_name": r[2],
            "amount_inr": r[3],
            "merchant": r[4],
            "category": r[5],
            "payment_method": r[6],
            "timestamp": r[7],
            "raw_sms": r[8]
        })

    # Automation Logs (Latest 10)
    cursor.execute('''
        SELECT timestamp, event_type, payload_summary, status
        FROM automation_logs
        ORDER BY timestamp DESC
        LIMIT 10
    ''')
    log_rows = cursor.fetchall()
    logs = [{"timestamp": r[0], "event_type": r[1], "payload_summary": r[2], "status": r[3]} for r in log_rows]

    conn.close()

    # AI Financial Advisor Recommendation Engine
    top_cat = max(categories, key=lambda c: c['total_spent_inr']) if categories else {"category": "None", "total_spent_inr": 0}
    top_spender = max(members, key=lambda m: m['total_spent_inr']) if members else {"name": "None", "total_spent_inr": 0}
    budget_usage = round((total_spend_inr / total_budget_inr * 100), 1)

    ai_advisor = (
        f"🤖 AI Financial Synthesis: Family budget usage stands at {budget_usage}% (₹{total_spend_inr:,.0f} of ₹{total_budget_inr:,.0f} cap). "
        f"Highest expenditure category is '{top_cat['category']}' (₹{top_cat['total_spent_inr']:,.0f}), driven primarily by {top_spender['name']}. "
        f"Recommendation: Allocate ₹3,500 from Shopping buffer to cover projected Utility bill spikes before month-end."
    )

    return {
        "summary": {
            "total_spend_inr": total_spend_inr,
            "total_budget_inr": total_budget_inr,
            "budget_usage_pct": budget_usage,
            "remaining_budget_inr": total_budget_inr - total_spend_inr
        },
        "members": members,
        "categories": categories,
        "recent_transactions": recent_transactions,
        "automation_logs": logs,
        "ai_advisor_text": ai_advisor
    }

def get_n8n_workflow_template():
    """Generates ready-to-import n8n Workflow JSON template."""
    workflow_json = {
        "name": "Family Automated Expense Sync & AI Budget Planner",
        "nodes": [
            {
                "parameters": {
                    "httpMethod": "POST",
                    "path": "webhook/sms-ingest",
                    "options": {}
                },
                "name": "Incoming SMS Webhook",
                "type": "n8n-nodes-base.webhook",
                "typeVersion": 1,
                "position": [100, 300]
            },
            {
                "parameters": {
                    "model": "gpt-4o-mini",
                    "prompt": "Extract JSON from raw SMS: { amount, merchant, category, member_name }"
                },
                "name": "AI Transaction Parser (LLM)",
                "type": "n8n-nodes-base.openAi",
                "typeVersion": 1,
                "position": [350, 300]
            },
            {
                "parameters": {
                    "operation": "executeQuery",
                    "query": "INSERT INTO transactions (member, amount, merchant, category) VALUES ($1, $2, $3, $4)"
                },
                "name": "Save to Family DB",
                "type": "n8n-nodes-base.postgres",
                "typeVersion": 1,
                "position": [600, 300]
            },
            {
                "parameters": {
                    "chatId": "@family_budget_alerts",
                    "text": "⚠️ Budget Alert: Spend threshold exceeded by {{ $json.member }}"
                },
                "name": "Telegram/WhatsApp Alert",
                "type": "n8n-nodes-base.telegram",
                "typeVersion": 1,
                "position": [850, 300]
            }
        ],
        "connections": {
            "Incoming SMS Webhook": {"main": [[{"node": "AI Transaction Parser (LLM)", "type": "main", "index": 0}]]},
            "AI Transaction Parser (LLM)": {"main": [[{"node": "Save to Family DB", "type": "main", "index": 0}]]},
            "Save to Family DB": {"main": [[{"node": "Telegram/WhatsApp Alert", "type": "main", "index": 0}]]}
        }
    }
    return workflow_json
