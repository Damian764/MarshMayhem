import json, uuid, zipfile, pathlib, subprocess, shutil
root = pathlib.Path(__file__).resolve().parent.parent
pid = 'com.damian.marshmayhem'
plug = root / f'{pid}.sdPlugin'
action = pid + '.tile'
manifest = {
    "$schema": "https://schemas.elgato.com/streamdeck/plugins/manifest.json",
    "UUID": pid, "Name": "Marsh Mayhem", "Version": "1.5.0.0", "Author": "Damian",
    "Description": "A play-money duck hunting slot for Stream Deck XL. Runs fully offline.",
    "Category": "Marsh Mayhem", "CategoryIcon": "imgs/category", "Icon": "imgs/plugin",
    "CodePath": "bin/plugin.js", "SDKVersion": 2,
    "Nodejs": {"Version": "24"}, "Software": {"MinimumVersion": "7.1"},
    "OS": [{"Platform": "windows", "MinimumVersion": "10"}, {"Platform": "mac", "MinimumVersion": "12"}],
    "Profiles": [{"Name": "profiles/Marsh Mayhem", "DeviceType": 2, "Readonly": False, "DontAutoSwitchWhenInstalled": False}],
    "Actions": [{"UUID": action, "Name": "Game Tile", "Icon": "imgs/action", "Controllers": ["Keypad"],
                 "Tooltip": "Fill all 32 keys of an XL with this. Each key knows its job from its position.",
                 "SupportedInMultiActions": False, "UserTitleEnabled": False,
                 "States": [{"Image": "imgs/key", "ShowTitle": False}]}],
}
(plug / 'manifest.json').write_text(json.dumps(manifest, indent=2))

# icons
art = plug / 'bin' / 'art.js'
def svg(expr):
    return subprocess.check_output(['node', '-e', f'const a=require({json.dumps(str(art))});process.stdout.write({expr})'])
def png(name, data, size):
    for suffix, s in (('', size), ('@2x', size * 2)):
        subprocess.run(['rsvg-convert', '-w', str(s), '-h', str(s), '-o', str(plug / 'imgs' / f'{name}{suffix}.png')], input=data, check=True)
png('plugin', svg("a.tile('gold')"), 256)
png('category', svg("a.tile('green')"), 28)
png('action', svg("a.tile('wild')"), 20)
png('key', svg("a.tile('brown')"), 72)

# bundled XL profile (V3 format): an empty default page plus one page with 32 tiles
def uid(n): return str(uuid.uuid5(uuid.NAMESPACE_URL, pid + n)).upper()
model = '20GAT9902'
keys = {f'{c},{r}': {"ActionID": uid(f'k{c}{r}').lower(), "LinkedTitle": True, "Name": "Game Tile",
                     "Plugin": {"Name": "Marsh Mayhem", "UUID": pid, "Version": "1.5.0.0"}, "Resources": None,
                     "Settings": {}, "State": 0, "States": [{"ShowTitle": False}], "UUID": action}
        for r in range(4) for c in range(8)}
prof = plug / 'profiles' / 'Marsh Mayhem.streamDeckProfile'
base = f'Profiles/{uid("profile")}.sdProfile'
with zipfile.ZipFile(prof, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('package.json', json.dumps({"AppVersion": "7.3.1.22604", "DeviceModel": model, "DeviceSettings": None,
               "FormatVersion": 1, "OSType": "Windows", "OSVersion": "10.0", "RequiredPlugins": [pid]}))
    z.writestr(f'{base}/manifest.json', json.dumps({"Device": {"Model": model, "UUID": ""}, "Name": "Marsh Mayhem",
               "Pages": {"Current": "00000000-0000-0000-0000-000000000000", "Default": uid('empty').lower(), "Pages": [uid('game').lower()]},
               "Version": "3.0"}))
    for page, actions in (('empty', None), ('game', keys)):
        z.writestr(f'{base}/Profiles/{uid(page)}/manifest.json',
                   json.dumps({"Controllers": [{"Actions": actions, "Type": "Keypad"}], "Icon": "", "Name": ""}))

dist = root / 'dist'
shutil.rmtree(dist, ignore_errors=True); dist.mkdir()
with zipfile.ZipFile(dist / 'MarshMayhem.streamDeckPlugin', 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted(plug.rglob('*')):
        if f.is_file(): z.write(f, f.relative_to(root))
shutil.copy(prof, dist / 'Marsh Mayhem XL.streamDeckProfile')
