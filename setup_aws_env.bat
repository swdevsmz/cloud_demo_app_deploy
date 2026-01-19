@echo off
set /p AWS_ACCESS_KEY_ID="Enter AWS Access Key ID: "
set /p AWS_SECRET_ACCESS_KEY="Enter AWS Secret Access Key: "
set /p AWS_SESSION_TOKEN="Enter AWS Session Token (optional): "

echo Setting environment variables for current session...
set AWS_ACCESS_KEY_ID=%AWS_ACCESS_KEY_ID%
set AWS_SECRET_ACCESS_KEY=%AWS_SECRET_ACCESS_KEY%
if not "%AWS_SESSION_TOKEN%"=="" set AWS_SESSION_TOKEN=%AWS_SESSION_TOKEN%

echo Done. Valid for this terminal session only.
cmd /k
