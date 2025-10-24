# FastReport Cloud - DataSource API Guide

## Quick Start

### 1. Configure Your Credentials

Open `datasource-demo.js` and update:

```javascript
const CONFIG = {
  apiKey: 'YOUR_API_KEY',           // Already set!
  subscriptionId: 'YOUR_SUB_ID',    // Update this
  templateId: 'YOUR_TEMPLATE_ID',   // Optional for now
  baseUrl: 'fastreport.cloud'
};
```

### 2. Run the Demo

```bash
node datasource-demo.js
```

This will:
1. ✅ Test API connection
2. ✅ List existing DataSources
3. ✅ Create a new DataSource with your transaction schema
4. ✅ Show how to update data at runtime
5. ✅ (Optional) Generate a report if template is configured

---

## What This Does

### Your Transaction Data Structure

```json
{
  "ID": 1,
  "InventoryID": "INV-01",
  "TransactionDate": "2025-10-20",
  "TransactionQuantity": "12",
  "TransactionReason": "Buying Books for WinSchool",
  "Remark": "Purchased",
  "TransactionPrice": 125.50
}
```

### The Schema Defines Fields for Template Designers

```json
{
  "type": "object",
  "properties": {
    "ID": { "type": "integer" },
    "InventoryID": { "type": "string" },
    "TransactionDate": { "type": "string", "format": "date" },
    "TransactionQuantity": { "type": "string" },
    "TransactionReason": { "type": "string" },
    "Remark": { "type": "string" },
    "TransactionPrice": { "type": "number" }
  }
}
```

---

## API Workflow

### Step 1: Create DataSource (One-Time Setup)

```javascript
const dataSource = await createDataSource("InventoryTransactions");
// Returns: { id: "abc123...", name: "InventoryTransactions", ... }
```

**What happens:**
- Creates a DataSource in FastReport Cloud
- Defines the schema (field names and types)
- Includes sample data (base64 encoded)
- Template designers can now see and use these fields

### Step 2: Update Data at Runtime

```javascript
const newData = {
  ID: 2,
  InventoryID: "INV-02",
  TransactionDate: "2025-10-24",
  TransactionQuantity: "25",
  TransactionReason: "Office Supplies Purchase",
  Remark: "Urgent Order",
  TransactionPrice: 450.75
};

await updateDataSourceWithData(dataSourceId, newData);
```

**What happens:**
- Encodes your custom data to base64
- Updates the DataSource connection string
- Next report generation will use this new data

### Step 3: Generate Report

```javascript
const taskResult = await generateReportWithDataSource();
// Report uses the DataSource with your custom data
```

---

## API Endpoints Used

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/v1/Configuration` | GET | Test connection |
| `/api/data/v1/DataSources` | GET | List all DataSources |
| `/api/data/v1/DataSources` | POST | Create new DataSource |
| `/api/data/v1/DataSources/{id}` | GET | Get DataSource details |
| `/api/data/v1/DataSources/{id}/connectionString` | PUT | Update data at runtime |
| `/api/data/v1/DataSources/{id}` | DELETE | Delete DataSource |
| `/api/tasks/v1/tasks` | POST | Generate report |
| `/download/r/{id}` | GET | Download report PDF |

---

## How the Connection String Works

FastReport Cloud DataSources use a connection string with base64-encoded data:

```
Json=<base64_json_data>;JsonSchema=<base64_schema>;Encoding=utf-8
```

**Example:**

```javascript
// Your data
const data = { ID: 1, InventoryID: "INV-01", ... };
const schema = { type: "object", properties: { ... } };

// Encode to base64
const jsonBase64 = Buffer.from(JSON.stringify(data)).toString('base64');
const schemaBase64 = Buffer.from(JSON.stringify(schema)).toString('base64');

// Build connection string
const connectionString = `Json=${jsonBase64};JsonSchema=${schemaBase64};Encoding=utf-8`;
```

---

## Template Design

### In FastReport Designer:

1. **Connect to DataSource**
   - Open your template in FastReport Designer
   - Go to Data → Add DataSource
   - Select "InventoryTransactions"
   - You'll see all fields: ID, InventoryID, TransactionDate, etc.

2. **Use Fields in Template**
   ```
   Transaction Receipt
   -------------------
   ID: [ID]
   Inventory: [InventoryID]
   Date: [TransactionDate]
   Quantity: [TransactionQuantity]
   Reason: [TransactionReason]
   Price: $[TransactionPrice]
   Remark: [Remark]
   ```

3. **Save and Upload**
   - Save template as `.frx` file
   - Upload to FastReport Cloud
   - Note the template ID

---

## Full Workflow Example

```javascript
// 1. Create DataSource (do this once)
const dataSource = await createDataSource("InventoryTransactions");
const dataSourceId = dataSource.id;

// 2. Designer creates template using "InventoryTransactions" fields

// 3. At runtime, for each report request:
const customData = {
  ID: 123,
  InventoryID: "INV-123",
  TransactionDate: "2025-10-24",
  TransactionQuantity: "50",
  TransactionReason: "Monthly Stock",
  Remark: "Regular Order",
  TransactionPrice: 999.99
};

// Update DataSource with custom data
await updateDataSourceWithData(dataSourceId, customData);

// Generate report (uses the updated data)
const task = await generateReportWithDataSource();

// Download PDF
await downloadReport(task.id, `./transaction-${customData.ID}.pdf`);
```

---

## Key Functions

### `createDataSource(name)`
Creates a new DataSource with your schema.

**Returns:** DataSource object with `id`

### `updateDataSourceWithData(dataSourceId, data)`
Updates DataSource with new transaction data.

**Use case:** Pass different data for each report generation

### `listDataSources()`
Lists all DataSources in your subscription.

**Use case:** Find existing DataSource IDs

### `getDataSource(dataSourceId)`
Gets details of a specific DataSource.

**Use case:** Verify DataSource configuration

### `deleteDataSource(dataSourceId)`
Deletes a DataSource.

**Use case:** Clean up test DataSources

### `generateReportWithDataSource()`
Creates a report generation task using the DataSource.

**Returns:** Task object with report `id`

### `downloadReport(reportId, outputPath)`
Downloads the generated PDF report.

---

## Troubleshooting

### ❌ "401 Unauthorized"
- Check `apiKey` is correct
- Verify base64 encoding: `apikey:YOUR_KEY`

### ❌ "403 Forbidden"
- Verify `subscriptionId` is correct
- Check subscription is active

### ❌ "DataSource creation fails"
- Ensure `subscriptionId` is set
- Verify JSON schema is valid
- Check connection string format

### ❌ "Report generation fails"
- Upload a template first
- Verify template references the DataSource
- Ensure template field names match schema

---

## Next Steps

1. ✅ Run `node datasource-demo.js` to create your DataSource
2. 📝 Design a template in FastReport Designer using the DataSource fields
3. ⬆️ Upload template to FastReport Cloud
4. 🔧 Update `CONFIG.templateId` in the script
5. 🎉 Run again to generate reports with custom data!

---

## Advanced: Multiple Transactions (Array Data)

If you need to show **multiple transactions** in a table, modify the schema:

```javascript
const transactionsSchema = {
  type: "object",
  properties: {
    transactions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          ID: { type: "integer" },
          InventoryID: { type: "string" },
          TransactionDate: { type: "string" },
          TransactionQuantity: { type: "string" },
          TransactionReason: { type: "string" },
          Remark: { type: "string" },
          TransactionPrice: { type: "number" }
        }
      }
    }
  }
};

const multipleTransactions = {
  transactions: [
    { ID: 1, InventoryID: "INV-01", ... },
    { ID: 2, InventoryID: "INV-02", ... },
    { ID: 3, InventoryID: "INV-03", ... }
  ]
};
```

Then in your template, create a **Data Band** that loops through `transactions`.

---

## Resources

- **API Swagger**: https://fastreport.cloud/api/swagger/index.html
- **FastReport Cloud**: https://fastreport.cloud
- **Designer Download**: https://www.fast-report.com/downloads
