@echo off
echo Starting Mobile Shop System...
cd /d "D:\Mobile_Shop\project2"
echo Navigated to project folder.
echo Running docker-compose...
docker-compose up -d
echo -----------------------------------
echo If you saw an error above, check if Docker Desktop is running!
pause