import os
import subprocess
import concurrent.futures

ZENODO_BASE_URL = 'https://zenodo.org/records/14983362/files/'
FILES_TO_DOWNLOAD = [
    'daily_energy_met_MU.csv',
    'Maharashtra.csv',
    'Karnataka.csv',
    'Gujarat.csv',
    'Tamil_Nadu.csv',
    'Uttar_Pradesh.csv'
]

def download_file(filename, target_dir):
    filepath = os.path.join(target_dir, filename)
    if os.path.exists(filepath):
        print(f"Already downloaded: {filename}")
        return filepath
    
    url = f"{ZENODO_BASE_URL}{filename}?download=1"
    print(f"Downloading {filename} via curl...")
    
    result = subprocess.run(
        ["curl", "-s", "-L", "-o", filepath, url],
        capture_output=True,
        text=True
    )
    
    if result.returncode == 0:
        print(f"Successfully downloaded {filename}")
        return filepath
    else:
        print(f"Error downloading {filename}: {result.stderr}")
        return None

def download_all_zenodo_data(raw_dir):
    print(f"Downloading {len(FILES_TO_DOWNLOAD)} key files from Zenodo...")
    
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
        futures = [executor.submit(download_file, f, raw_dir) for f in FILES_TO_DOWNLOAD]
        for future in concurrent.futures.as_completed(futures):
            future.result()
            
    print("Zenodo download complete.")
