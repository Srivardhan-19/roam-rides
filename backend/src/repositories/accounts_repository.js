import { pool } from '../config/database.js';

export async function findAccountByLogin(login) {
  const [rows] = await pool.execute(
    `SELECT user_id, username, email, password_hash, role, account_status
     FROM USER_ACCOUNT WHERE username = ? OR email = ? LIMIT 1`,
    [login, login]
  );
  return rows[0] || null;
}

export async function findAccountById(userId) {
  const [rows] = await pool.execute(
    `SELECT user_id, username, email, role, account_status
     FROM USER_ACCOUNT WHERE user_id = ? LIMIT 1`, [userId]
  );
  return rows[0] || null;
}

export async function createCustomerAccount({ username, email, passwordHash, fullName, phone }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [account] = await connection.execute(
      `INSERT INTO USER_ACCOUNT (username, email, password_hash, role)
       VALUES (?, ?, ?, 'CUSTOMER')`, [username, email, passwordHash]
    );
    await connection.execute(
      `INSERT INTO CUSTOMER (customer_id, full_name, phone)
       VALUES (?, ?, ?)`, [account.insertId, fullName, phone || null]
    );
    await connection.commit();
    return { user_id: account.insertId, username, email, role: 'CUSTOMER' };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
