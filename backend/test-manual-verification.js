import http from 'http';

function makeRequest(options, postData) {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, data: JSON.parse(data) });
                } catch (e) {
                    resolve({ status: res.statusCode, data });
                }
            });
        });

        req.on('error', reject);
        if (postData) req.write(postData);
        req.end();
    });
}

async function testManualVerification() {
    console.log('🧪 Testing Manual Indian Number Verification...\n');

    const invalidUser = {
        name: 'Invalid User',
        email: `invalid_${Date.now()}@test.com`,
        mobile: '1234567890', // Invalid: starts with 1
        password: 'TestPassword123!'
    };

    const validUser = {
        name: 'Valid User',
        email: `valid_${Date.now()}@test.com`,
        mobile: '9876543210', // Valid: starts with 9
        password: 'TestPassword123!'
    };

    try {
        // Test 1: Invalid Mobile Number
        console.log('📝 Test 1: Registering with INVALID mobile number (1234567890)...');
        const invalidResponse = await makeRequest({
            hostname: 'localhost',
            port: 5000,
            path: '/api/auth/register',
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        }, JSON.stringify(invalidUser));

        console.log('Status:', invalidResponse.status);
        if (invalidResponse.status === 400) {
            console.log('✅ Correctly rejected invalid mobile number.\n');
        } else {
            console.log('❌ FAILED: Should have rejected invalid mobile number.\n');
            console.log('Response:', invalidResponse.data);
        }

        // Test 2: Valid Mobile Number
        console.log('📝 Test 2: Registering with VALID mobile number (9876543210)...');
        // Note: If user already exists, we might get 400, which is fine for this test if it validates regex first.
        // But to be sure, we used a unique email. Mobile might duplicate if I ran this before.
        // Let's use a random mobile to avoid duplication errors if possible, or handle "exists" error.
        validUser.mobile = '9' + Math.floor(Math.random() * 1000000000).toString().padStart(9, '0');
        console.log(`Using mobile: ${validUser.mobile}`);

        const validResponse = await makeRequest({
            hostname: 'localhost',
            port: 5000,
            path: '/api/auth/register',
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        }, JSON.stringify(validUser));

        console.log('Status:', validResponse.status);

        if (validResponse.status === 201) {
            console.log('✅ User created successfully!');
            console.log('User Data:', validResponse.data.user);

            if (validResponse.data.user.mobileVerified === true) {
                console.log('✅ mobileVerified is TRUE (Correct).');
            } else {
                console.log('❌ mobileVerified is FALSE (Incorrect).');
            }
        } else if (validResponse.status === 400 && validResponse.data.error?.includes('exists')) {
            console.log('⚠️ User already exists. Cannot verify mobileVerified status directly without login.');
        } else {
            console.log('❌ FAILED: Unexpected response.');
            console.log('Response:', validResponse.data);
        }

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.log('Make sure the backend server is running on port 5000.');
    }
}

testManualVerification();
