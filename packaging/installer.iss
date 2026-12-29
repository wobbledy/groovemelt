; Makes GroovemeltSetup.exe. Installs for the current user, so it never asks for an admin password.
#ifndef Version
  #define Version "0.0.0"
#endif

[Setup]
AppId={{6E0B0D0C-5C0B-4C7E-9B51-6F2C1C4D8A37}
AppName=Groovemelt
AppVersion={#Version}
AppPublisher=wobbledy
AppPublisherURL=https://github.com/wobbledy/groovemelt
DefaultDirName={autopf}\Groovemelt
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
LicenseFile=..\LICENSE
SetupIconFile=icon.ico
UninstallDisplayIcon={app}\Groovemelt.exe
OutputDir=..\dist
OutputBaseFilename=GroovemeltSetup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
CloseApplications=force

[Tasks]
Name: desktopicon; Description: "Add a desktop shortcut"
Name: startup; Description: "Start Groovemelt when I sign in"; Flags: unchecked

[Files]
Source: "..\dist\Groovemelt\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion

[InstallDelete]
Type: filesandordirs; Name: "{app}\_internal"

[Icons]
Name: "{autoprograms}\Groovemelt"; Filename: "{app}\Groovemelt.exe"
Name: "{autodesktop}\Groovemelt"; Filename: "{app}\Groovemelt.exe"; Tasks: desktopicon
Name: "{userstartup}\Groovemelt"; Filename: "{app}\Groovemelt.exe"; Parameters: "--no-browser"; Tasks: startup

[Run]
Filename: "{app}\Groovemelt.exe"; Description: "Open Groovemelt"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "{sys}\taskkill.exe"; Parameters: "/f /im Groovemelt.exe"; Flags: runhidden; RunOnceId: "Close"
