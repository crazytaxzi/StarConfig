using System.Windows.Input;

namespace StarConfig;

public static class StarbindKeyboardInput
{
    public static string Name(Key key) => key switch
    {
        >= Key.D0 and <= Key.D9 => ((int)key - (int)Key.D0).ToString(),
        >= Key.NumPad0 and <= Key.NumPad9 => $"np_{(int)key - (int)Key.NumPad0}",
        Key.Space => "space",
        Key.Tab => "tab",
        Key.Enter or Key.Return => "enter",
        Key.Escape => "escape",
        Key.Back => "backspace",
        Key.CapsLock => "capslock",
        Key.LeftCtrl => "lctrl",
        Key.RightCtrl => "rctrl",
        Key.LeftShift => "lshift",
        Key.RightShift => "rshift",
        Key.LeftAlt => "lalt",
        Key.RightAlt => "ralt",
        Key.LWin => "lwin",
        Key.RWin => "rwin",
        Key.Apps => "apps",
        Key.Insert => "insert",
        Key.Delete => "delete",
        Key.Home => "home",
        Key.End => "end",
        Key.PageUp => "pgup",
        Key.PageDown => "pgdn",
        Key.Left => "left",
        Key.Right => "right",
        Key.Up => "up",
        Key.Down => "down",
        Key.Oem3 => "tilde",
        Key.OemMinus => "minus",
        Key.OemPlus => "equals",
        Key.OemOpenBrackets => "lbracket",
        Key.OemCloseBrackets => "rbracket",
        Key.OemPipe => "backslash",
        Key.OemSemicolon => "semicolon",
        Key.OemQuotes => "apostrophe",
        Key.OemComma => "comma",
        Key.OemPeriod => "period",
        Key.OemQuestion => "slash",
        Key.Divide => "np_divide",
        Key.Multiply => "np_multiply",
        Key.Subtract => "np_subtract",
        Key.Add => "np_add",
        Key.Decimal => "np_decimal",
        _ => key.ToString().ToLowerInvariant()
    };
}
