#nullable enable
using System;
using System.Drawing;
using System.Linq;
using Forms=System.Windows.Forms;
namespace GamePlayer.Desktop;
internal static class BookmarkPicker {
    internal static object Pick(string bounds) {
        var b=bounds.Split(',').Select(int.Parse).ToArray();if(b.Length!=4||b[2]<1||b[3]<1)throw new ArgumentException("Invalid client bounds.");
        using var box=new Forms.Form {FormBorderStyle=Forms.FormBorderStyle.None,TopMost=true,ShowInTaskbar=false,StartPosition=Forms.FormStartPosition.Manual,Bounds=new Rectangle(b[0],b[1],b[2],b[3]),AutoScaleMode=Forms.AutoScaleMode.None,BackColor=Color.Black,Opacity=.30,Cursor=Forms.Cursors.Cross,KeyPreview=true};
        Point? start=null;Rectangle area=Rectangle.Empty;
        void UpdateArea(Point end){if(start is not Point p)return;int x=Math.Clamp(end.X,0,box.ClientSize.Width),y=Math.Clamp(end.Y,0,box.ClientSize.Height);area=Rectangle.FromLTRB(Math.Min(x,p.X),Math.Min(y,p.Y),Math.Max(x,p.X),Math.Max(y,p.Y));box.Invalidate();}
        box.MouseDown+=(_,e)=>{if(e.Button==Forms.MouseButtons.Left){start=e.Location;box.Capture=true;}};
        box.MouseMove+=(_,e)=>UpdateArea(e.Location);
        box.Paint+=(_,e)=>{if(!area.IsEmpty){e.Graphics.FillRectangle(Brushes.RoyalBlue,area);e.Graphics.DrawRectangle(Pens.White,area);} };
        box.KeyDown+=(_,e)=>{if(e.KeyCode==Forms.Keys.Escape)box.DialogResult=Forms.DialogResult.Cancel;};
        box.MouseUp+=(_,e)=>{if(start==null||e.Button!=Forms.MouseButtons.Left)return;UpdateArea(e.Location);box.Capture=false;start=null;if(area.Width>0&&area.Height>0)box.DialogResult=Forms.DialogResult.OK;};
        if(box.ShowDialog()!=Forms.DialogResult.OK)return new {canceled=true};
        bool zh=System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName=="zh";
        using var dialog=new Forms.Form {Text=zh?"截图书签名称":"Screenshot bookmark name",StartPosition=Forms.FormStartPosition.CenterScreen,FormBorderStyle=Forms.FormBorderStyle.FixedDialog,ClientSize=new Size(336,82),MaximizeBox=false,MinimizeBox=false,TopMost=true};
        using var name=new Forms.TextBox {Left=10,Top=10,Width=316,MaxLength=64};using var ok=new Forms.Button {Text=zh?"保存":"Save",Left=165,Top=43,DialogResult=Forms.DialogResult.OK,Enabled=false};using var cancel=new Forms.Button {Text=zh?"取消":"Cancel",Left=249,Top=43,DialogResult=Forms.DialogResult.Cancel};
        name.TextChanged+=(_,_)=>ok.Enabled=!string.IsNullOrWhiteSpace(name.Text);dialog.Controls.AddRange(new Forms.Control[]{name,ok,cancel});dialog.AcceptButton=ok;dialog.CancelButton=cancel;
        if(dialog.ShowDialog()!=Forms.DialogResult.OK)return new {canceled=true};return new {name=name.Text.Trim(),region=new {x=area.X,y=area.Y,width=area.Width,height=area.Height}};
    }
}
