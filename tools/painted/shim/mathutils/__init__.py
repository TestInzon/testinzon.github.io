class Vector(tuple):
    def __new__(c,v): return tuple.__new__(c,v)
