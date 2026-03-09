import axios from 'axios';

const API_URL = 'http://localhost:5000/api/health';

async function verifyHealth() {
    console.log('Verifying Health Check API...');
    try {
        const response = await axios.get(API_URL);
        console.log('Status Code:', response.status);
        if (response.status === 200 && response.data.status === 'success') {
            console.log('Health Check API is WORKING properly!');
            console.log('Response:', JSON.stringify(response.data, null, 2));
        } else {
            console.log('Health Check API returned unexpected data:', response.data);
        }
    } catch (error) {
        console.error('Health Check API FAILED:', error.message);
        if (error.response) {
            console.error('Response Data:', error.response.data);
        }
    }
}

verifyHealth();
