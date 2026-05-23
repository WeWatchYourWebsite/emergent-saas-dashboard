#!/usr/bin/env python3
"""
Backend API tests for Supabase-backed SaaS notes app
Tests auth, notes CRUD with RLS, and admin endpoints
"""

import requests
import uuid
import sys
import time

# Configuration
BASE_URL = "https://notekeeper-saas.preview.emergentagent.com/api"
SUPABASE_URL = "https://macojsvbgvmqqqtgjuer.supabase.co"
SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1hY29qc3ZiZ3ZtcXFxdGdqdWVyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTUwNTQ5NywiZXhwIjoyMDk1MDgxNDk3fQ.Z2fw9YddvjUbffusjZDaa82q33cHwre2DyBvM5w2FkI"

# Test state
test_results = {
    "passed": 0,
    "failed": 0,
    "errors": []
}

def log_test(name, passed, message=""):
    """Log test result"""
    if passed:
        test_results["passed"] += 1
        print(f"✅ PASS: {name}")
        if message:
            print(f"   {message}")
    else:
        test_results["failed"] += 1
        test_results["errors"].append(f"{name}: {message}")
        print(f"❌ FAIL: {name}")
        print(f"   {message}")

def test_signup(email, password, full_name="Test User"):
    """Test POST /api/auth/signup"""
    print(f"\n🔹 Testing signup with {email}")
    try:
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json={"email": email, "password": password, "full_name": full_name},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if "session" in data and "access_token" in data["session"]:
                log_test(
                    "Auth signup",
                    True,
                    f"User created with access_token: {data['session']['access_token'][:20]}..."
                )
                return data["session"]["access_token"], data["user"]["id"]
            else:
                log_test("Auth signup", False, f"Missing session/access_token in response: {data}")
                return None, None
        else:
            log_test("Auth signup", False, f"Status {response.status_code}: {response.text}")
            return None, None
    except Exception as e:
        log_test("Auth signup", False, f"Exception: {str(e)}")
        return None, None

def test_login(email, password):
    """Test POST /api/auth/login"""
    print(f"\n🔹 Testing login with {email}")
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"email": email, "password": password},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if "session" in data and "access_token" in data["session"]:
                log_test("Auth login", True, "Login successful with session")
                return data["session"]["access_token"]
            else:
                log_test("Auth login", False, f"Missing session in response: {data}")
                return None
        else:
            log_test("Auth login", False, f"Status {response.status_code}: {response.text}")
            return None
    except Exception as e:
        log_test("Auth login", False, f"Exception: {str(e)}")
        return None

def test_auth_me(token):
    """Test GET /api/auth/me"""
    print(f"\n🔹 Testing GET /api/auth/me")
    try:
        response = requests.get(
            f"{BASE_URL}/auth/me",
            headers={"Authorization": f"Bearer {token}"},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if "user" in data and "profile" in data:
                role = data["profile"].get("role", "unknown")
                log_test("Auth /me endpoint", True, f"User profile retrieved with role: {role}")
                return data["user"], data["profile"]
            else:
                log_test("Auth /me endpoint", False, f"Missing user/profile in response: {data}")
                return None, None
        else:
            log_test("Auth /me endpoint", False, f"Status {response.status_code}: {response.text}")
            return None, None
    except Exception as e:
        log_test("Auth /me endpoint", False, f"Exception: {str(e)}")
        return None, None

def test_create_note(token, title, content):
    """Test POST /api/notes"""
    print(f"\n🔹 Creating note: {title}")
    try:
        response = requests.post(
            f"{BASE_URL}/notes",
            headers={"Authorization": f"Bearer {token}"},
            json={"title": title, "content": content},
            timeout=10
        )
        
        if response.status_code == 201:
            data = response.json()
            if "note" in data and "id" in data["note"]:
                log_test("Create note", True, f"Note created with ID: {data['note']['id']}")
                return data["note"]["id"]
            else:
                log_test("Create note", False, f"Missing note/id in response: {data}")
                return None
        else:
            log_test("Create note", False, f"Status {response.status_code}: {response.text}")
            return None
    except Exception as e:
        log_test("Create note", False, f"Exception: {str(e)}")
        return None

def test_get_notes(token, expected_count=None):
    """Test GET /api/notes"""
    print(f"\n🔹 Getting notes")
    try:
        response = requests.get(
            f"{BASE_URL}/notes",
            headers={"Authorization": f"Bearer {token}"},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if "notes" in data:
                count = len(data["notes"])
                if expected_count is not None:
                    if count == expected_count:
                        log_test("Get notes", True, f"Retrieved {count} notes (expected {expected_count})")
                    else:
                        log_test("Get notes", False, f"Retrieved {count} notes, expected {expected_count}")
                else:
                    log_test("Get notes", True, f"Retrieved {count} notes")
                return data["notes"]
            else:
                log_test("Get notes", False, f"Missing notes in response: {data}")
                return None
        else:
            log_test("Get notes", False, f"Status {response.status_code}: {response.text}")
            return None
    except Exception as e:
        log_test("Get notes", False, f"Exception: {str(e)}")
        return None

def test_update_note(token, note_id, new_content):
    """Test PATCH /api/notes/:id"""
    print(f"\n🔹 Updating note {note_id}")
    try:
        response = requests.patch(
            f"{BASE_URL}/notes/{note_id}",
            headers={"Authorization": f"Bearer {token}"},
            json={"content": new_content},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if "note" in data:
                log_test("Update note", True, f"Note updated successfully")
                return True
            else:
                log_test("Update note", False, f"Missing note in response: {data}")
                return False
        else:
            log_test("Update note", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        log_test("Update note", False, f"Exception: {str(e)}")
        return False

def test_delete_note(token, note_id):
    """Test DELETE /api/notes/:id"""
    print(f"\n🔹 Deleting note {note_id}")
    try:
        response = requests.delete(
            f"{BASE_URL}/notes/{note_id}",
            headers={"Authorization": f"Bearer {token}"},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if data.get("ok"):
                log_test("Delete note", True, "Note deleted successfully")
                return True
            else:
                log_test("Delete note", False, f"Unexpected response: {data}")
                return False
        else:
            log_test("Delete note", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        log_test("Delete note", False, f"Exception: {str(e)}")
        return False

def test_admin_users_forbidden(token):
    """Test GET /api/admin/users as non-admin (should be 403)"""
    print(f"\n🔹 Testing admin endpoint as non-admin (expect 403)")
    try:
        response = requests.get(
            f"{BASE_URL}/admin/users",
            headers={"Authorization": f"Bearer {token}"},
            timeout=10
        )
        
        if response.status_code == 403:
            log_test("Admin endpoint forbidden for non-admin", True, "Correctly returned 403")
            return True
        else:
            log_test("Admin endpoint forbidden for non-admin", False, f"Expected 403, got {response.status_code}: {response.text}")
            return False
    except Exception as e:
        log_test("Admin endpoint forbidden for non-admin", False, f"Exception: {str(e)}")
        return False

def promote_user_to_admin(user_id):
    """Promote user to admin via Supabase REST API"""
    print(f"\n🔹 Promoting user {user_id} to admin via Supabase REST API")
    try:
        response = requests.patch(
            f"{SUPABASE_URL}/rest/v1/profiles?id=eq.{user_id}",
            headers={
                "apikey": SERVICE_ROLE_KEY,
                "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
                "Content-Type": "application/json",
                "Prefer": "return=minimal"
            },
            json={"role": "admin"},
            timeout=10
        )
        
        if response.status_code in [200, 204]:
            log_test("Promote user to admin", True, f"User {user_id} promoted to admin")
            return True
        else:
            log_test("Promote user to admin", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        log_test("Promote user to admin", False, f"Exception: {str(e)}")
        return False

def test_admin_list_users(token):
    """Test GET /api/admin/users as admin"""
    print(f"\n🔹 Testing GET /api/admin/users as admin")
    try:
        response = requests.get(
            f"{BASE_URL}/admin/users",
            headers={"Authorization": f"Bearer {token}"},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if "users" in data:
                count = len(data["users"])
                log_test("Admin list users", True, f"Retrieved {count} users")
                return data["users"]
            else:
                log_test("Admin list users", False, f"Missing users in response: {data}")
                return None
        else:
            log_test("Admin list users", False, f"Status {response.status_code}: {response.text}")
            return None
    except Exception as e:
        log_test("Admin list users", False, f"Exception: {str(e)}")
        return None

def test_admin_change_role(token, user_id, new_role):
    """Test PATCH /api/admin/users/:id/role"""
    print(f"\n🔹 Changing user {user_id} role to {new_role}")
    try:
        response = requests.patch(
            f"{BASE_URL}/admin/users/{user_id}/role",
            headers={"Authorization": f"Bearer {token}"},
            json={"role": new_role},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if data.get("ok"):
                log_test("Admin change user role", True, f"Role changed to {new_role}")
                return True
            else:
                log_test("Admin change user role", False, f"Unexpected response: {data}")
                return False
        else:
            log_test("Admin change user role", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        log_test("Admin change user role", False, f"Exception: {str(e)}")
        return False

def test_admin_delete_self(token, user_id):
    """Test DELETE /api/admin/users/:id (self - should fail)"""
    print(f"\n🔹 Testing admin delete self (expect 400)")
    try:
        response = requests.delete(
            f"{BASE_URL}/admin/users/{user_id}",
            headers={"Authorization": f"Bearer {token}"},
            timeout=10
        )
        
        if response.status_code == 400:
            log_test("Admin cannot delete self", True, "Correctly prevented self-deletion")
            return True
        else:
            log_test("Admin cannot delete self", False, f"Expected 400, got {response.status_code}: {response.text}")
            return False
    except Exception as e:
        log_test("Admin cannot delete self", False, f"Exception: {str(e)}")
        return False

def test_admin_delete_user(token, user_id):
    """Test DELETE /api/admin/users/:id"""
    print(f"\n🔹 Deleting user {user_id}")
    try:
        response = requests.delete(
            f"{BASE_URL}/admin/users/{user_id}",
            headers={"Authorization": f"Bearer {token}"},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if data.get("ok"):
                log_test("Admin delete user", True, "User deleted successfully")
                return True
            else:
                log_test("Admin delete user", False, f"Unexpected response: {data}")
                return False
        else:
            log_test("Admin delete user", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        log_test("Admin delete user", False, f"Exception: {str(e)}")
        return False

def test_unauthorized_access():
    """Test endpoints without authorization (should be 401)"""
    print(f"\n🔹 Testing unauthorized access (expect 401)")
    try:
        response = requests.get(f"{BASE_URL}/notes", timeout=10)
        if response.status_code == 401:
            log_test("Unauthorized access to notes", True, "Correctly returned 401")
        else:
            log_test("Unauthorized access to notes", False, f"Expected 401, got {response.status_code}")
    except Exception as e:
        log_test("Unauthorized access to notes", False, f"Exception: {str(e)}")

def test_wrong_password(email):
    """Test login with wrong password (should be 401)"""
    print(f"\n🔹 Testing login with wrong password (expect 401)")
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"email": email, "password": "wrongpassword123"},
            timeout=10
        )
        if response.status_code == 401:
            log_test("Login with wrong password", True, "Correctly returned 401")
        else:
            log_test("Login with wrong password", False, f"Expected 401, got {response.status_code}")
    except Exception as e:
        log_test("Login with wrong password", False, f"Exception: {str(e)}")

def main():
    """Run all backend tests"""
    print("=" * 80)
    print("BACKEND API TESTS - Supabase SaaS Notes App")
    print("=" * 80)
    
    # Generate unique test data
    test_id = str(uuid.uuid4())[:8]
    user1_email = f"test+user1_{test_id}@example.com"
    user1_password = f"TestPass123!{test_id}"
    user2_email = f"test+user2_{test_id}@example.com"
    user2_password = f"TestPass456!{test_id}"
    
    print(f"\n📋 Test Configuration:")
    print(f"   Base URL: {BASE_URL}")
    print(f"   User 1: {user1_email}")
    print(f"   User 2: {user2_email}")
    
    # Test 1: Signup user 1
    user1_token, user1_id = test_signup(user1_email, user1_password, "Test User One")
    if not user1_token:
        print("\n❌ Cannot continue without user1 token")
        return
    
    # Test 2: Login user 1
    user1_token_login = test_login(user1_email, user1_password)
    if not user1_token_login:
        print("\n⚠️  Login failed, but continuing with signup token")
    else:
        user1_token = user1_token_login  # Use login token
    
    # Test 3: GET /api/auth/me
    user1_data, user1_profile = test_auth_me(user1_token)
    if user1_profile and user1_profile.get("role") != "user":
        log_test("User1 default role", False, f"Expected role 'user', got '{user1_profile.get('role')}'")
    else:
        log_test("User1 default role", True, "User1 has default role 'user'")
    
    # Test 4: Create notes for user 1
    note1_id = test_create_note(user1_token, "My First Note", "This is the content of my first note")
    note2_id = test_create_note(user1_token, "Shopping List", "- Milk\n- Eggs\n- Bread")
    note3_id = test_create_note(user1_token, "Meeting Notes", "Discussed project timeline and deliverables")
    
    # Test 5: GET notes for user 1
    user1_notes = test_get_notes(user1_token, expected_count=3)
    
    # Test 6: Update a note
    if note2_id:
        test_update_note(user1_token, note2_id, "- Milk\n- Eggs\n- Bread\n- Butter")
    
    # Test 7: Delete a note
    if note3_id:
        test_delete_note(user1_token, note3_id)
        # Verify deletion
        test_get_notes(user1_token, expected_count=2)
    
    # Test 8: Create user 2 and test RLS isolation
    user2_token, user2_id = test_signup(user2_email, user2_password, "Test User Two")
    if user2_token:
        # User 2 should see no notes (RLS isolation)
        user2_notes = test_get_notes(user2_token, expected_count=0)
        if user2_notes is not None and len(user2_notes) == 0:
            log_test("RLS isolation", True, "User2 cannot see User1's notes")
        else:
            log_test("RLS isolation", False, f"User2 can see {len(user2_notes) if user2_notes else 'unknown'} notes")
    
    # Test 9: Non-admin cannot access admin endpoints
    if user2_token:
        test_admin_users_forbidden(user2_token)
    
    # Test 10: Promote user1 to admin
    if user1_id:
        if promote_user_to_admin(user1_id):
            # Wait a moment for the change to propagate
            time.sleep(1)
            # Verify promotion by calling /api/auth/me again
            user1_data, user1_profile = test_auth_me(user1_token)
            if user1_profile and user1_profile.get("role") == "admin":
                log_test("User1 promoted to admin verified", True, "User1 now has admin role")
            else:
                log_test("User1 promoted to admin verified", False, f"User1 role is '{user1_profile.get('role') if user1_profile else 'unknown'}'")
    
    # Test 11: Admin can list users
    users = test_admin_list_users(user1_token)
    if users:
        user_count = len(users)
        if user_count >= 2:
            log_test("Admin list includes both users", True, f"Found {user_count} users")
        else:
            log_test("Admin list includes both users", False, f"Expected at least 2 users, found {user_count}")
    
    # Test 12: Admin can change user role
    if user2_id:
        test_admin_change_role(user1_token, user2_id, "admin")
        # Verify by listing users again
        users = test_admin_list_users(user1_token)
        if users:
            user2_in_list = next((u for u in users if u["id"] == user2_id), None)
            if user2_in_list and user2_in_list.get("role") == "admin":
                log_test("User2 role changed to admin", True, "User2 now has admin role")
            else:
                log_test("User2 role changed to admin", False, f"User2 role is '{user2_in_list.get('role') if user2_in_list else 'unknown'}'")
    
    # Test 13: Admin cannot delete self
    if user1_id:
        test_admin_delete_self(user1_token, user1_id)
    
    # Test 14: Admin can delete other user
    if user2_id:
        test_admin_delete_user(user1_token, user2_id)
        # Verify deletion
        users = test_admin_list_users(user1_token)
        if users:
            user2_in_list = next((u for u in users if u["id"] == user2_id), None)
            if not user2_in_list:
                log_test("User2 deleted verification", True, "User2 no longer in user list")
            else:
                log_test("User2 deleted verification", False, "User2 still in user list")
    
    # Test 15: Negative tests
    test_unauthorized_access()
    test_wrong_password(user1_email)
    
    # Summary
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    print(f"✅ Passed: {test_results['passed']}")
    print(f"❌ Failed: {test_results['failed']}")
    print(f"📊 Total:  {test_results['passed'] + test_results['failed']}")
    
    if test_results["failed"] > 0:
        print("\n❌ FAILED TESTS:")
        for error in test_results["errors"]:
            print(f"   - {error}")
        sys.exit(1)
    else:
        print("\n🎉 ALL TESTS PASSED!")
        sys.exit(0)

if __name__ == "__main__":
    main()
