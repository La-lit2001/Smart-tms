-- Smart Transport Management System Database Schema
-- Run this file to set up the database

CREATE DATABASE IF NOT EXISTS smart_tms;
USE smart_tms;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'guard') NOT NULL DEFAULT 'guard',
  full_name VARCHAR(100),
  email VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Vehicles Table
CREATE TABLE IF NOT EXISTS vehicles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_number VARCHAR(20) UNIQUE NOT NULL,
  owner_name VARCHAR(100) NOT NULL,
  vehicle_type ENUM('Car', 'Bike', 'Truck', 'Van', 'Bus', 'Other') NOT NULL,
  purpose ENUM('Staff', 'Visitor', 'Delivery', 'Resident', 'Emergency') NOT NULL,
  qr_code TEXT,
  phone_number VARCHAR(20),
  email VARCHAR(100),
  notes TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Vehicle Logs Table
CREATE TABLE IF NOT EXISTS vehicle_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_id INT NOT NULL,
  entry_time DATETIME,
  exit_time DATETIME,
  status ENUM('INSIDE', 'OUTSIDE') DEFAULT 'OUTSIDE',
  guard_id INT,
  entry_guard_id INT,
  exit_guard_id INT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (guard_id) REFERENCES users(id) ON SET NULL,
  FOREIGN KEY (entry_guard_id) REFERENCES users(id) ON SET NULL,
  FOREIGN KEY (exit_guard_id) REFERENCES users(id) ON SET NULL
);

-- Insert default admin user (password: admin123)
INSERT IGNORE INTO users (username, password, role, full_name, email) VALUES 
('admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 'System Administrator', 'admin@smarttms.com'),
('guard1', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'guard', 'Gate Guard 1', 'guard1@smarttms.com');

-- Note: Default password for both accounts is "password"
-- Please change these immediately after setup!

-- Index for performance
CREATE INDEX idx_vehicle_logs_vehicle_id ON vehicle_logs(vehicle_id);
CREATE INDEX idx_vehicle_logs_entry_time ON vehicle_logs(entry_time);
CREATE INDEX idx_vehicle_logs_status ON vehicle_logs(status);
CREATE INDEX idx_vehicles_number ON vehicles(vehicle_number);
