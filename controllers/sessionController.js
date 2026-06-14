import pool from '../config/db.js'; 

export const checkToken = async (req, res) => {
    // Console logs for your debugging
    console.log("checkToken request body:", req.body);

    try {
        const token = req.body?.token;
        const uuid = req.body?.uuid;

        // 1. Validate input
        if (!token || !uuid) {
            return res.json({
                success: false,
                message: 'Token and UUID are required'
            });
        }

        // 2. Database Lookup
        const [rows] = await pool.query(
            `SELECT * FROM user_sessions WHERE auth_token = ?`,
            [token]
        );

        if (rows.length === 0) {
            return res.json({
                success: false,
                message: "Invalid Token"
            });
        }

        const row = rows[0];

        // 3. Expiration Check
        if (row.expires_at && new Date(row.expires_at) < new Date()) {
            return res.json({
                success: false,
                message: "Token Expired"
            });
        }

        // 4. Device Lock Logic (Registering UUID if empty)
        if (row.device_uuid === null || row.device_uuid === '') {
            await pool.query(
                `UPDATE user_sessions SET device_uuid = ? WHERE id = ?`,
                [uuid, row.id]
            );
            row.device_uuid = uuid;
        }

        // 5. Enforce Device Lock
        if (row.device_uuid !== uuid) {
            return res.json({
                success: false,
                message: "Please login with registered mobile"
            });
        }

        /**
         * MODIFICATION: 
         * We hardcode 'version.html' here. 
         * We use the key name 'redirect' to match your frontend code.
         */
        const targetPage = 'version.html';

        return res.json({
            success: true,
            redirect: targetPage // This matches: location.href = data.redirect
        });

    } catch (err) {
        console.error("Server Error:", err.message);
        return res.status(500).json({
            success: false,
            message: "System Error: " + err.message
        });
    }
};