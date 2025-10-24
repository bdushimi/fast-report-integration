/**
 * FastReport Cloud - Setup Runtime Template (ONE-TIME SETUP)
 *
 * This script automates the conversion of a design template to a runtime template:
 * 1. Downloads design template
 * 2. Converts DataSource field references to ReportParameter references
 * 3. Uploads as new runtime template
 * 4. Defines parameters via API
 *
 * Run this once per template, or whenever designers update the design template.
 */

const https = require('https');
const fs = require('fs');

const CONFIG = {
  apiKey: 'iqcsfp65yax8cbkd65tsofuf9dua9y5asqj69xq5kd5uwxex5eao',
  subscriptionId: '68dced11b70d893c811f3040',

  // Design template (created by designers with DataSource)
  designTemplateId: '68fb7d21b70d893c812058c0',
  designTemplateName: 'Transaction Template (Design)',

  // Runtime template (will be created by this script)
  runtimeTemplateName: 'Transaction Template (Runtime - Auto)',
  parentFolderId: '68dced11b70d893c811f303d',

  baseUrl: 'fastreport.cloud'
};

// Field definitions for the transaction report
const FIELD_DEFINITIONS = [
  { name: 'ID', dataType: 'System.String' },
  { name: 'InventoryID', dataType: 'System.String' },
  { name: 'TransactionDate', dataType: 'System.String' },
  { name: 'TransactionQuantity', dataType: 'System.String' },
  { name: 'TransactionReason', dataType: 'System.String' },
  { name: 'Remark', dataType: 'System.String' },
  { name: 'TransactionPrice', dataType: 'System.String' }
];

function getAuthHeader() {
  const credentials = `apikey:${CONFIG.apiKey}`;
  const base64Credentials = Buffer.from(credentials).toString('base64');
  return `Basic ${base64Credentials}`;
}

function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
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
    if (postData) req.write(postData);
    req.end();
  });
}

async function downloadTemplate(templateId) {
  console.log('📥 Step 1: Downloading design template...');

  return new Promise((resolve, reject) => {
    const options = {
      hostname: CONFIG.baseUrl,
      path: `/download/t/${templateId}`,
      method: 'GET',
      headers: { 'Authorization': getAuthHeader() }
    };

    https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          console.log('   ✅ Design template downloaded');
          resolve(data);
        } else {
          reject(new Error(`Failed to download: ${res.statusCode}`));
        }
      });
    }).on('error', reject).end();
  });
}

function convertToRuntimeTemplate(templateXml) {
  console.log('🔧 Step 2: Converting field references...');
  console.log('   Converting [JSON.item.FieldName] → [FieldName]');

  // Remove DataSource connection
  let modified = templateXml.replace(
    /<JsonDataSourceConnection[\s\S]*?<\/JsonDataSourceConnection>/g,
    ''
  );

  // Add parameter definitions to Dictionary
  const parameterDefinitions = FIELD_DEFINITIONS.map(field =>
    `    <Parameter Name="${field.name}" DataType="${field.dataType}"/>`
  ).join('\n');

  modified = modified.replace(
    /<Dictionary>/,
    `<Dictionary>\n    <!-- ReportParameters defined for API -->\n${parameterDefinitions}`
  );

  // Convert field references
  modified = modified.replace(/\[JSON\.item\.(\w+)\]/g, '[$1]');

  console.log('   ✅ Template converted');
  return modified;
}

async function uploadRuntimeTemplate(templateContent, templateName) {
  console.log('📤 Step 3: Uploading runtime template...');

  const FormData = require('form-data');
  const form = new FormData();

  form.append('Name', templateName);
  form.append('SubscriptionId', CONFIG.subscriptionId);
  form.append('ParentId', CONFIG.parentFolderId);
  form.append('FileContent', Buffer.from(templateContent), {
    filename: 'template.frx',
    contentType: 'application/octet-stream'
  });

  return new Promise((resolve, reject) => {
    const options = {
      hostname: CONFIG.baseUrl,
      path: '/api/rp/v1/Templates/File',
      method: 'POST',
      headers: {
        'Authorization': getAuthHeader(),
        ...form.getHeaders()
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const result = JSON.parse(data);
          console.log(`   ✅ Runtime template uploaded! ID: ${result.id}`);
          resolve(result);
        } else {
          reject(new Error(`Upload failed: ${res.statusCode} - ${data}`));
        }
      });
    });

    req.on('error', reject);
    form.pipe(req);
  });
}

async function defineTemplateParameters(templateId) {
  console.log('📋 Step 4: Defining parameters via API...');

  const payload = {
    "$t": "ReportParametersVM",
    "parameters": FIELD_DEFINITIONS
  };

  const postData = JSON.stringify(payload);

  const options = {
    hostname: CONFIG.baseUrl,
    path: `/api/rp/v1/Templates/File/${templateId}/parameters`,
    method: 'PUT',
    headers: {
      'Authorization': getAuthHeader(),
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  await makeRequest(options, postData);
  console.log('   ✅ Parameters defined');
}

async function saveConfig(runtimeTemplateId) {
  const config = {
    designTemplateId: CONFIG.designTemplateId,
    designTemplateName: CONFIG.designTemplateName,
    runtimeTemplateId: runtimeTemplateId,
    runtimeTemplateName: CONFIG.runtimeTemplateName,
    createdAt: new Date().toISOString()
  };

  fs.writeFileSync(
    './runtime-template-config.json',
    JSON.stringify(config, null, 2)
  );

  console.log('\n💾 Configuration saved to: runtime-template-config.json');
}

async function main() {
  console.log('\n' + '='.repeat(70));
  console.log('FastReport Cloud - Runtime Template Setup');
  console.log('='.repeat(70));
  console.log(`\nDesign Template: ${CONFIG.designTemplateName}`);
  console.log(`Design Template ID: ${CONFIG.designTemplateId}`);
  console.log(`Runtime Template: ${CONFIG.runtimeTemplateName}\n`);

  try {
    // Step 1: Download design template
    const designTemplate = await downloadTemplate(CONFIG.designTemplateId);

    // Step 2: Convert to runtime template
    const runtimeTemplate = convertToRuntimeTemplate(designTemplate);

    // Step 3: Upload runtime template
    const uploadResult = await uploadRuntimeTemplate(runtimeTemplate, CONFIG.runtimeTemplateName);
    const runtimeTemplateId = uploadResult.id;

    // Wait for upload to complete
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Step 4: Define parameters
    await defineTemplateParameters(runtimeTemplateId);

    // Save configuration
    await saveConfig(runtimeTemplateId);

    console.log('\n' + '='.repeat(70));
    console.log('✅ SUCCESS! Runtime Template Ready');
    console.log('='.repeat(70));
    console.log(`\n📋 Runtime Template ID: ${runtimeTemplateId}`);
    console.log('\n📝 Next Steps:');
    console.log('   1. Use generate-report-final.js to generate reports');
    console.log('   2. All reports will use ReportParameters (no cache issues!)');
    console.log('   3. Re-run this script if designers update the design template');
    console.log('='.repeat(70) + '\n');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error('\nFull error:', error);
    throw error;
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  CONFIG,
  downloadTemplate,
  convertToRuntimeTemplate,
  uploadRuntimeTemplate,
  defineTemplateParameters
};
