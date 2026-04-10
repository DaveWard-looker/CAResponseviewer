import json
import sys

# This script is ONLY used to fix a specific log dumping issue where the entire
# JSON content is wrapped in outer quotes and internal quotes are doubled up (escaped).
# It does NOT modify the actual data or structure of the logs themselves, so it
# will not corrupt your comparative testing data.

def fix_log(file_path):
    with open(file_path, 'r') as f:
        content = f.read().strip()
    
    # Check if the file is wrapped in outer quotes
    if content.startswith('"') and content.endswith('"'):
        print("Detected wrapped JSON string. Fixing...")
        # Remove outer quotes
        content = content[1:-1]
        # Replace escaped double quotes ("") with normal double quotes (")
        content = content.replace('""', '"')
    
    try:
        # Verify it's valid JSON now
        data = json.loads(content)
        print("JSON is valid. Saving fixed file.")
        with open(file_path, 'w') as f:
            json.dump(data, f, indent=2)
        print("File fixed successfully.")
    except json.JSONDecodeError as e:
        print(f"Failed to parse JSON even after fix: {e}")
        # Print a snippet around the error
        pos = e.pos
        start = max(0, pos - 50)
        end = min(len(content), pos + 50)
        print(f"Snippet around error: {content[start:end]}")

if __name__ == "__main__":
    if len(sys.argv) > 1:
        fix_log(sys.argv[1])
    else:
        print("Usage: python3 fix_log.py <file_path>")
