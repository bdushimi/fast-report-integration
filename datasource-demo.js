/**
 * FastReport Cloud API - DataSource Creation Script
 *
 * This script demonstrates how to:
 * 1. Authenticate with FastReport Cloud
 * 2. Define a DataSource structure with JSON schema
 * 3. Create a DataSource via API with your transaction structure
 * 4. Pass inline JSON data at runtime
 * 5. Generate reports using the DataSource
 */

const https = require('https');
const fs = require('fs');

// ========================================
// CONFIGURATION - UPDATE THESE VALUES
// ========================================
const CONFIG = {
  // Get your API key from: https://fastreport.cloud/account/signin?r=https://fastreport.cloud/api/manage/v1/ApiKeys
  apiKey: 'iqcsfp65yax8cbkd65tsofuf9dua9y5asqj69xq5kd5uwxex5eao',

  // Your FastReport Cloud subscription ID
  subscriptionId: '68dced11b70d893c811f3040',

  // Your template file ID (after uploading a template)
  templateId: 'YOUR_TEMPLATE_ID_HERE',

  // FastReport Cloud API base URL
  baseUrl: 'fastreport.cloud'
};

// ========================================
// TRANSACTION DATA SCHEMA & SAMPLE DATA
// ========================================

/**
 * JSON Schema that defines the structure of your transaction data
 * This tells FastReport what fields are available and their types
 */
const transactionSchema = {
  type: "object",
  properties: {
    ID: { type: "integer" },
    InventoryID: { type: "string" },
    TransactionDate: { type: "string", format: "date" },
    TransactionQuantity: { type: "string" },
    TransactionReason: { type: "string" },
    Remark: { type: "string" },
    TransactionPrice: { type: "number" }
  },
  required: ["ID", "InventoryID", "TransactionDate"]
};

/**
 * Sample transaction data
 * This is the actual data you'll send at runtime
 */
const sampleTransactionData = {
  ID: 1,
  InventoryID: "INV-01",
  TransactionDate: "2025-10-20",
  TransactionQuantity: "12",
  TransactionReason: "Buying Books for WinSchool",
  Remark: "Purchased",
  TransactionPrice: 125.50
};

// ========================================
// HELPER FUNCTIONS
// ========================================

/**
 * Creates Authorization header with base64 encoded API key
 */
function getAuthHeader() {
  const credentials = `apikey:${CONFIG.apiKey}`;
  const base64Credentials = Buffer.from(credentials).toString('base64');
  return `Basic ${base64Credentials}`;
}

/**
 * Makes an HTTPS request
 */
function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve({
              statusCode: res.statusCode,
              headers: res.headers,
              body: data ? JSON.parse(data) : null
            });
          } catch (e) {
            resolve({
              statusCode: res.statusCode,
              headers: res.headers,
              body: data
            });
          }
        } else {
          reject(new Error(`Request failed with status ${res.statusCode}: ${data}`));
        }
      });
    });

    req.on('error', reject);

    if (postData) {
      req.write(postData);
    }

    req.end();
  });
}

// ========================================
// API FUNCTIONS
// ========================================

/**
 * Test API connection by fetching configuration
 */
async function testConnection() {
  console.log('\n📡 Testing API connection...');

  const options = {
    hostname: CONFIG.baseUrl,
    path: '/api/v1/Configuration',
    method: 'GET',
    headers: {
      'Authorization': getAuthHeader(),
      'Accept': 'application/json'
    }
  };

  try {
    const response = await makeRequest(options);
    console.log('✅ Connection successful!');
    console.log('Server Configuration:', JSON.stringify(response.body, null, 2));
    return true;
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    return false;
  }
}

/**
 * List existing DataSources
 */
async function listDataSources() {
  console.log('\n📊 Listing DataSources...');

  const options = {
    hostname: CONFIG.baseUrl,
    path: '/api/data/v1/DataSources',
    method: 'GET',
    headers: {
      'Authorization': getAuthHeader(),
      'Accept': 'application/json'
    }
  };

  try {
    const response = await makeRequest(options);
    console.log('✅ DataSources retrieved:');
    console.log(JSON.stringify(response.body, null, 2));
    return response.body;
  } catch (error) {
    console.error('❌ Failed to list DataSources:', error.message);
    return null;
  }
}

/**
 * Create a DataSource with transaction schema
 * This defines the structure that template designers will use
 */
async function createDataSource(dataSourceName = "InventoryTransactions") {
  console.log(`\n📊 Creating DataSource: ${dataSourceName}...`);

  // Convert JSON data and schema to base64
  const jsonDataBase64 = Buffer.from(JSON.stringify(sampleTransactionData)).toString('base64');
  const schemaBase64 = Buffer.from(JSON.stringify(transactionSchema)).toString('base64');

  // Build connection string
  const connectionString = `Json=${jsonDataBase64};JsonSchema=${schemaBase64};Encoding=utf-8`;

  const payload = {
    name: dataSourceName,
    connectionString: connectionString,
    subscriptionId: CONFIG.subscriptionId,
    connectionType: "JSON"
  };

  console.log('\nRequest Payload:');
  console.log(JSON.stringify(payload, null, 2));

  const postData = JSON.stringify(payload);

  const options = {
    hostname: CONFIG.baseUrl,
    path: '/api/data/v1/DataSources',
    method: 'POST',
    headers: {
      'Authorization': getAuthHeader(),
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  try {
    const response = await makeRequest(options, postData);
    console.log('✅ DataSource created successfully!');
    console.log('DataSource ID:', response.body.id);
    console.log('DataSource Details:', JSON.stringify(response.body, null, 2));
    return response.body;
  } catch (error) {
    console.error('❌ Failed to create DataSource:', error.message);
    return null;
  }
}

/**
 * Update DataSource connection string with new inline data
 * Use this to pass different transaction data at runtime
 */
async function updateDataSourceWithData(dataSourceId, transactionData) {
  console.log(`\n🔄 Updating DataSource ${dataSourceId} with new data...`);

  // Convert new transaction data to base64
  const jsonDataBase64 = Buffer.from(JSON.stringify(transactionData)).toString('base64');
  const schemaBase64 = Buffer.from(JSON.stringify(transactionSchema)).toString('base64');

  // Build new connection string with updated data
  const connectionString = `Json=${jsonDataBase64};JsonSchema=${schemaBase64};Encoding=utf-8`;

  const payload = {
    connectionString: connectionString
  };

  const postData = JSON.stringify(payload);

  const options = {
    hostname: CONFIG.baseUrl,
    path: `/api/data/v1/DataSources/${dataSourceId}/connectionString`,
    method: 'PUT',
    headers: {
      'Authorization': getAuthHeader(),
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  try {
    const response = await makeRequest(options, postData);
    console.log('✅ DataSource updated successfully!');
    return response.body;
  } catch (error) {
    console.error('❌ Failed to update DataSource:', error.message);
    return null;
  }
}

/**
 * Get DataSource details
 */
async function getDataSource(dataSourceId) {
  console.log(`\n📊 Getting DataSource ${dataSourceId}...`);

  const options = {
    hostname: CONFIG.baseUrl,
    path: `/api/data/v1/DataSources/${dataSourceId}`,
    method: 'GET',
    headers: {
      'Authorization': getAuthHeader(),
      'Accept': 'application/json'
    }
  };

  try {
    const response = await makeRequest(options);
    console.log('✅ DataSource retrieved:');
    console.log(JSON.stringify(response.body, null, 2));
    return response.body;
  } catch (error) {
    console.error('❌ Failed to get DataSource:', error.message);
    return null;
  }
}

/**
 * Delete a DataSource
 */
async function deleteDataSource(dataSourceId) {
  console.log(`\n🗑️  Deleting DataSource ${dataSourceId}...`);

  const options = {
    hostname: CONFIG.baseUrl,
    path: `/api/data/v1/DataSources/${dataSourceId}`,
    method: 'DELETE',
    headers: {
      'Authorization': getAuthHeader(),
      'Accept': 'application/json'
    }
  };

  try {
    const response = await makeRequest(options);
    console.log('✅ DataSource deleted successfully!');
    return true;
  } catch (error) {
    console.error('❌ Failed to delete DataSource:', error.message);
    return false;
  }
}

/**
 * Generate a report using the DataSource
 * NOTE: Template must reference the DataSource fields
 */
async function generateReportWithDataSource() {
  console.log('\n📄 Generating report with DataSource...');

  const taskPayload = {
    "$t": "CreatePrepareTemplateTaskVM",
    "subscriptionId": CONFIG.subscriptionId,
    "name": "Transaction Report from DataSource",
    "inputFile": {
      "entityId": CONFIG.templateId
    },
    "exports": [
      {
        "$t": "CreateExportReportTaskVM",
        "format": "Pdf"
      }
    ]
  };

  const postData = JSON.stringify(taskPayload);

  const options = {
    hostname: CONFIG.baseUrl,
    path: '/api/tasks/v1/tasks',
    method: 'POST',
    headers: {
      'Authorization': getAuthHeader(),
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  try {
    const response = await makeRequest(options, postData);
    console.log('✅ Report task created successfully!');
    console.log('Task Response:', JSON.stringify(response.body, null, 2));
    return response.body;
  } catch (error) {
    console.error('❌ Failed to generate report:', error.message);
    return null;
  }
}

/**
 * Download a generated report
 */
async function downloadReport(reportId, outputPath = './transaction-report.pdf') {
  console.log(`\n⬇️  Downloading report ${reportId}...`);

  const options = {
    hostname: CONFIG.baseUrl,
    path: `/download/r/${reportId}`,
    method: 'GET',
    headers: {
      'Authorization': getAuthHeader()
    }
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const fileStream = fs.createWriteStream(outputPath);

        res.pipe(fileStream);

        fileStream.on('finish', () => {
          fileStream.close();
          console.log(`✅ Report downloaded successfully: ${outputPath}`);
          resolve(outputPath);
        });
      } else {
        reject(new Error(`Failed to download report: ${res.statusCode}`));
      }
    });

    req.on('error', reject);
    req.end();
  });
}

// ========================================
// MAIN EXECUTION
// ========================================

async function main() {
  console.log('===========================================');
  console.log('FastReport Cloud - DataSource Creation Demo');
  console.log('===========================================');

  // Validate configuration
  if (CONFIG.apiKey === 'YOUR_API_KEY_HERE') {
    console.error('\n❌ Please update CONFIG.apiKey with your actual API key');
    console.log('\nGet your API key from:');
    console.log('https://fastreport.cloud/account/signin?r=https://fastreport.cloud/api/manage/v1/ApiKeys');
    return;
  }

  if (CONFIG.subscriptionId === 'YOUR_SUBSCRIPTION_ID_HERE') {
    console.error('\n❌ Please update CONFIG.subscriptionId');
    console.log('\nFind it in your FastReport Cloud dashboard');
    return;
  }

  // Step 1: Test connection
  console.log('\n' + '='.repeat(50));
  console.log('STEP 1: Testing API Connection');
  console.log('='.repeat(50));

  const connected = await testConnection();
  if (!connected) {
    console.error('\n❌ Cannot proceed without valid connection');
    return;
  }

  // Step 2: List existing DataSources
  console.log('\n' + '='.repeat(50));
  console.log('STEP 2: Listing existing DataSources');
  console.log('='.repeat(50));
  await listDataSources();

  // Step 3: Create DataSource with transaction schema
  console.log('\n' + '='.repeat(50));
  console.log('STEP 3: Creating DataSource with Transaction Schema');
  console.log('='.repeat(50));
  console.log('\nTransaction Schema:');
  console.log(JSON.stringify(transactionSchema, null, 2));
  console.log('\nSample Data:');
  console.log(JSON.stringify(sampleTransactionData, null, 2));

  const dataSource = await createDataSource("InventoryTransactions");

  if (!dataSource || !dataSource.id) {
    console.error('\n❌ Failed to create DataSource. Cannot proceed.');
    return;
  }

  const dataSourceId = dataSource.id;

  // Step 4: Retrieve the created DataSource
  console.log('\n' + '='.repeat(50));
  console.log('STEP 4: Retrieving created DataSource');
  console.log('='.repeat(50));
  await getDataSource(dataSourceId);

  // Step 5: Update DataSource with different data (runtime example)
  console.log('\n' + '='.repeat(50));
  console.log('STEP 5: Updating DataSource with new transaction data');
  console.log('='.repeat(50));

  const newTransactionData = {
    ID: 2,
    InventoryID: "INV-02",
    TransactionDate: "2025-10-24",
    TransactionQuantity: "25",
    TransactionReason: "Office Supplies Purchase",
    Remark: "Urgent Order",
    TransactionPrice: 450.75
  };

  console.log('New Transaction Data:');
  console.log(JSON.stringify(newTransactionData, null, 2));

  await updateDataSourceWithData(dataSourceId, newTransactionData);

  // Step 6: Generate report (if template is configured)
  if (CONFIG.templateId !== 'YOUR_TEMPLATE_ID_HERE') {
    console.log('\n' + '='.repeat(50));
    console.log('STEP 6: Generating Report with DataSource');
    console.log('='.repeat(50));

    const taskResult = await generateReportWithDataSource();

    if (taskResult && taskResult.id) {
      console.log('\n⏳ Waiting for report generation...');
      await new Promise(resolve => setTimeout(resolve, 5000));
      await downloadReport(taskResult.id);
    }
  } else {
    console.log('\n' + '='.repeat(50));
    console.log('NEXT STEPS');
    console.log('='.repeat(50));
    console.log('\n✅ DataSource created successfully!');
    console.log(`📊 DataSource ID: ${dataSourceId}`);
    console.log(`📋 DataSource Name: InventoryTransactions`);
    console.log('\n📝 To generate reports:');
    console.log('   1. Design a template in FastReport Designer');
    console.log('   2. Connect to this DataSource: InventoryTransactions');
    console.log('   3. Use these fields in your template:');
    console.log('      - ID (integer)');
    console.log('      - InventoryID (string)');
    console.log('      - TransactionDate (string)');
    console.log('      - TransactionQuantity (string)');
    console.log('      - TransactionReason (string)');
    console.log('      - Remark (string)');
    console.log('      - TransactionPrice (number)');
    console.log('   4. Upload template and set CONFIG.templateId');
    console.log('   5. Run this script again to generate reports');
  }

  // Optional: Clean up - delete the DataSource
  // Uncomment if you want to delete the test DataSource
  // console.log('\n' + '='.repeat(50));
  // console.log('CLEANUP: Deleting test DataSource');
  // console.log('='.repeat(50));
  // await deleteDataSource(dataSourceId);

  console.log('\n===========================================');
  console.log('Demo completed!');
  console.log('===========================================\n');
}

// Run the script
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  testConnection,
  listDataSources,
  createDataSource,
  getDataSource,
  updateDataSourceWithData,
  deleteDataSource,
  generateReportWithDataSource,
  downloadReport,
  transactionSchema,
  sampleTransactionData
};
