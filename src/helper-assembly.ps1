# Loads the helper's C# types from a per-user compiled cache keyed by the exact
# sources and runtime, so a process start skips the C# compile. Any cache
# failure falls back to the original in-memory Add-Type compile.
function Get-HelperDigest([byte[]]$bytes) {
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($sha.ComputeHash($bytes)).Replace('-', '').ToLowerInvariant() } finally { $sha.Dispose() }
}
function Get-HelperAssembly([string[]]$paths, [string[]]$references) {
    $directory = if ($env:DSH_GAME_PLAYER_HELPER_CACHE) { $env:DSH_GAME_PLAYER_HELPER_CACHE } else { Join-Path $env:LOCALAPPDATA 'dsh-game-player\helper-cache' }
    $identity = "$($PSVersionTable.PSEdition)|$([Environment]::Version)|$($references -join ',')"
    foreach ($path in $paths) { $identity += '|' + [IO.Path]::GetFileName($path) + ':' + (Get-HelperDigest ([IO.File]::ReadAllBytes($path))) }
    $key = Get-HelperDigest ([Text.Encoding]::UTF8.GetBytes($identity))
    $dll = Join-Path $directory "$key.dll"
    if ([IO.File]::Exists($dll)) { return $dll }
    # Compile to a private staging directory without loading the result, then
    # publish it with one rename. A concurrent helper may publish first.
    $staging = Join-Path $directory ('staging-' + [guid]::NewGuid().ToString('N'))
    [void][IO.Directory]::CreateDirectory($staging)
    try {
        $parameters = New-Object System.CodeDom.Compiler.CompilerParameters
        [void]$parameters.ReferencedAssemblies.AddRange([string[]]$references)
        $parameters.GenerateInMemory = $false
        $parameters.OutputAssembly = Join-Path $staging "$key.dll"
        $parameters.TempFiles = New-Object System.CodeDom.Compiler.TempFileCollection $staging, $false
        $provider = New-Object Microsoft.CSharp.CSharpCodeProvider
        try { $result = $provider.CompileAssemblyFromFile($parameters, [string[]]$paths) } finally { $provider.Dispose() }
        if ($result.Errors.HasErrors) { throw 'Helper assembly compile failed.' }
        try { [IO.File]::Move($parameters.OutputAssembly, $dll) } catch { if (-not [IO.File]::Exists($dll)) { throw } }
    } finally { Remove-Item -LiteralPath $staging -Recurse -Force -ErrorAction SilentlyContinue }
    return $dll
}
function Import-HelperTypes([string[]]$Names) {
    $references = @('System.dll', 'System.Core.dll', 'System.Drawing.dll')
    $paths = @($Names | ForEach-Object { Join-Path $PSScriptRoot $_ })
    $dll = $null
    try { $dll = Get-HelperAssembly $paths $references } catch {}
    if ($null -ne $dll) {
        # Load the bytes rather than the path: no file lock on the cache, and the
        # same in-memory form the fallback Add-Type compile produces.
        # An unloadable cache entry is removed so the next start rebuilds it.
        try { [void][Reflection.Assembly]::Load([IO.File]::ReadAllBytes($dll)); return }
        catch { Remove-Item -LiteralPath $dll -Force -ErrorAction SilentlyContinue }
    }
    Add-Type -ReferencedAssemblies $references -Path $paths
}
