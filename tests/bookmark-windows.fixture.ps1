# Two private off-screen top-level windows. No screenshot, focus change or input.
$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class BookmarkWindowFixture {
 [DllImport("user32.dll",CharSet=CharSet.Unicode,SetLastError=true)] public static extern IntPtr CreateWindowExW(int ex,string cls,string title,uint style,int x,int y,int w,int h,IntPtr parent,IntPtr menu,IntPtr module,IntPtr arg);
 [DllImport("user32.dll")] public static extern bool DestroyWindow(IntPtr hwnd);
}
'@
$windows=@()
try {
    foreach($class in @('Static','Button')) {
        $w=[BookmarkWindowFixture]::CreateWindowExW(0x08000080,$class,'Bookmark QA',[uint32]2415919104,-30000,-30000,320,180,0,0,0,0)
        if($w -eq [IntPtr]::Zero){throw 'Could not create private fixture window.'}
        $windows+=$w
    }
    $ticks=[Diagnostics.Process]::GetCurrentProcess().StartTime.ToUniversalTime().Ticks
    [Console]::WriteLine((ConvertTo-Json -Compress -InputObject @($windows | ForEach-Object {'{0}:{1}:{2}' -f $_.ToInt64(),$PID,$ticks})))
    [void][Console]::ReadLine()
}finally{foreach($w in $windows){[void][BookmarkWindowFixture]::DestroyWindow($w)}}
