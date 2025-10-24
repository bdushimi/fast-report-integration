# FastReport Cloud API Demo

This demo shows how to interact with FastReport Cloud API to generate reports with custom transaction data.

## Example Use Case

Generate a transaction receipt/report with the following data:

```json
{
    "ID": 1,
    "InventoryID": "INV-01",
    "TransactionDate": "2025-20-20",
    "TransactionQuantity": "12",
    "TransactionReason": "Buying Books for WinSchool",
    "Remark": "Purchased",
    "TransactionPrice": 125.50
}
```

## Prerequisites

1. **FastReport Cloud Account**: Sign up at https://fastreport.cloud
2. **API Key**: Get from https://fastreport.cloud/account/signin?r=https://fastreport.cloud/api/manage/v1/ApiKeys
3. **Subscription ID**: Found in your FastReport Cloud dashboard
4. **Template**: A `.frx` report template with parameters defined

## Quick Start

### Option 1: Node.js Script

```bash
# Install dependencies (none required, uses built-in modules)
node fastreport-test.js
```

**Before running:**
1. Open `fastreport-test.js`
2. Update the `CONFIG` section with your credentials:
   - `apiKey`: Your FastReport Cloud API key
   - `subscriptionId`: Your subscription ID
   - `templateId`: Your template file ID (after upload)

### Option 2: Bash/curl Script

```bash
# Make executable
chmod +x fastreport-test.sh

# Run
./fastreport-test.sh
```

**Before running:**
1. Open `fastreport-test.sh`
2. Update the configuration variables at the top
3. Requires `jq` for JSON parsing: `brew install jq` (macOS) or `apt-get install jq` (Linux)

## Step-by-Step Workflow

### 1. Get Your API Key

Visit:
```
https://fastreport.cloud/account/signin?r=https://fastreport.cloud/api/manage/v1/ApiKeys
```

Sign in, then either:
- Use the web interface to create an API key
- Use browser console (F12) to create via API

### 2. Create Authentication Header

The API key must be base64 encoded with the format `apikey:YOUR_KEY`:

**Node.js:**
```javascript
const credentials = `apikey:${apiKey}`;
const base64Credentials = Buffer.from(credentials).toString('base64');
const authHeader = `Basic ${base64Credentials}`;
```

**Bash:**
```bash
AUTH_HEADER="Authorization: Basic $(echo -n "apikey:${API_KEY}" | base64)"
```

### 3. Test Connection

```bash
curl -X GET "https://fastreport.cloud/api/v1/Configuration" \
  -H "Authorization: Basic YOUR_BASE64_KEY" \
  -H "Accept: application/json"
```

### 4. Upload a Template (Web UI)

1. Design your template in **FastReport Designer**
2. Define report parameters matching your data fields:
   - `ID` (String)
   - `InventoryID` (String)
   - `TransactionDate` (String)
   - `TransactionQuantity` (String)
   - `TransactionReason` (String)
   - `Remark` (String)
   - `TransactionPrice` (String)
3. Upload the `.frx` template to FastReport Cloud
4. Note the Template ID

### 5. Generate Report with Data

```bash
curl -X POST "https://fastreport.cloud/api/tasks/v1/tasks" \
  -H "Authorization: Basic YOUR_BASE64_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "$t": "CreatePrepareTemplateTaskVM",
    "subscriptionId": "YOUR_SUBSCRIPTION_ID",
    "name": "Transaction Report",
    "inputFile": {
      "entityId": "YOUR_TEMPLATE_ID"
    },
    "report_parameters": {
      "ID": "1",
      "InventoryID": "INV-01",
      "TransactionDate": "2025-20-20",
      "TransactionQuantity": "12",
      "TransactionReason": "Buying Books for WinSchool",
      "Remark": "Purchased",
      "TransactionPrice": "125.50"
    },
    "exports": [{
      "$t": "CreateExportReportTaskVM",
      "format": "Pdf"
    }]
  }'
```

### 6. Download Generated Report

```bash
curl -X GET "https://fastreport.cloud/download/r/REPORT_ID" \
  -H "Authorization: Basic YOUR_BASE64_KEY" \
  -o transaction-report.pdf
```

## API Endpoints Reference

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/v1/Configuration` | GET | Test connection & get server config |
| `/api/manage/v1/ApiKeys` | GET | List your API keys |
| `/api/manage/v1/ApiKeys` | POST | Create new API key |
| `/api/tasks/v1/tasks` | POST | Create report generation task |
| `/download/r/{id}` | GET | Download generated report |
| `/api/rp/v1/Templates/Folder/{id}/File` | POST | Upload template file |

## Report Parameters vs DataSource

### Use **ReportParameters** (this example) when:
- ✅ Single record/transaction
- ✅ Flat data structure (no arrays)
- ✅ Simple scalar values (strings, numbers, dates)

### Use **DataSource** when:
- ❌ Multiple records (lists/tables)
- ❌ Nested/complex data
- ❌ Arrays of items

## Template Design Tips

In your FastReport template:
1. Add report parameters (Data → Parameters)
2. Reference in text objects: `[ParameterName]`
3. Example:
   ```
   Transaction ID: [ID]
   Inventory: [InventoryID]
   Date: [TransactionDate]
   Quantity: [TransactionQuantity]
   Reason: [TransactionReason]
   Price: $[TransactionPrice]
   Remark: [Remark]
   ```

## Troubleshooting

### 401 Unauthorized
- Check API key is correct
- Verify base64 encoding: `apikey:YOUR_KEY`
- Ensure `Authorization: Basic` header is set

### 403 Forbidden
- Verify subscription is active
- Check subscription ID matches your account
- Ensure you have permissions for the template

### Template not found
- Verify template ID is correct
- Ensure template is uploaded to FastReport Cloud
- Check template is in the correct subscription

### Report generation fails
- Verify all parameter names in template match JSON keys
- Check parameter data types in template
- Ensure template has no syntax errors

## Next Steps

1. ✅ Test basic API connection
2. ✅ Upload your first template
3. ✅ Generate a report with sample data
4. 🔄 Integrate into your application
5. 🔄 Set up DataSources for complex data (if needed)

## Resources

- **API Documentation**: https://fastreport.cloud/api/swagger/index.html
- **FastReport Cloud**: https://fastreport.cloud
- **Support**: https://www.fast-report.com/support
