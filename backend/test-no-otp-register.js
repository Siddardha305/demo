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

async function testNoOtpRegistration() {
    console.log('🧪 Testing No-OTP Registration...\n');

    const uniqueId = Date.now();
    const user = {
        name: `Test User ${uniqueId}`,
        email: `no_otp_${uniqueId}@test.com`,
        mobile: '9' + Math.floor(Math.random() * 1000000000).toString().padStart(9, '0'),
        password: 'TestPassword123!'
    };

    try {
        console.log(`📝 Registering user: ${user.email}`);
        const response = await makeRequest({
            hostname: 'localhost',
            port: 5000,
            path: '/api/auth/register',
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        }, JSON.stringify(user));

        console.log('Status:', response.status);

        if (response.status === 201) {
            console.log('✅ User created successfully!');
            console.log('User Data:', response.data.user);

            if (response.data.user.emailVerified === true) {
                console.log('✅ emailVerified is TRUE (Correct).');
            } else {
                console.log('❌ emailVerified is FALSE (Incorrect).');
            }
        } else {
            console.log('❌ FAILED: Registration failed.');
            console.log('Response:', response.data);
        }

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.log('Make sure the backend server is running on port 5000.');
    }
}

testNoOtpRegistration();
