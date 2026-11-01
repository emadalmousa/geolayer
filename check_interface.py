import os
import sys
# import six

from KratosMultiphysics import *
from KratosMultiphysics.LayerApplication import *
from KratosMultiphysics.StructuralApplication import *
from KratosMultiphysics.FiniteCellApplication import *
from KratosMultiphysics.MortarApplication import *
from KratosMultiphysics.SoilMechanicsApplication import *
kernel = Kernel()


def checkInterface(GP):

### check in which layer is the Gauspoint

### Schritt 1: txt.-Datei einlesen

### Schritt 2: number of soil layer und number of points in x- and y-direction (n_sl, n_x, n_y) herauslesen aus der Datei und speichern (bei uns n_sl = 5, n_x = 21 und n_y = 3)

X = Vector(n_x*n_y)
Y = Vector(n_x*n_y
Z = Vector(n_x*n_y)

### Schritt 3: Schleife    
    for i in range(0:n_sl+1)
    	### Schritt 4: Schichtgrenzfunktionen erstellen aus txt.-Datei
    	
    	### X,Y,Z mit den Daten auffüllen
    	
    	f(x,y) = pythonfunction(X,Y,Z) ### Funktion approximieren
    	
	if ((GP[2]-f(GP[0],GP[1])) > 0)
		GP_layer = i
		break
	else
		print("Gauspoint is not in layer", i)
		

    return GP_layer
